import { useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  Download,
  Gauge,
  Loader2,
  Newspaper,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AiHubDownloadItem, AiHubItem, AiHubQueryMetric } from "../types";

interface AiHubDashboardProps {
  downloads: AiHubDownloadItem[];
  history: AiHubItem[];
  bookmarks: AiHubItem[];
  queryMetrics: AiHubQueryMetric[];
  loadedCatalogItems: AiHubItem[];
  onRunBenchmarkQuery: (tab: "papers" | "models" | "datasets", query?: string) => Promise<void>;
  onOpenTab: (tab: "papers" | "models" | "datasets" | "downloads") => void;
  onClearMetrics: () => void;
}

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
  unit?: string;
}

const TAB_LABELS: Record<AiHubQueryMetric["tab"], string> = {
  papers: "Daily Papers",
  models: "Modelos IA",
  datasets: "Datasets",
  spaces: "Spaces",
  files: "Archivos repo",
  arxivit: "ArXivIt",
};

function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatShortDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
}

function CustomChartTooltip({ active, payload, label, unit = "" }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const meta = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-sky-400/40 bg-white dark:bg-slate-950 px-3 py-2.5 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-slate-900 dark:text-sky-200">{label}</p>
      {typeof meta?.detail === "string" && meta.detail && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[220px] truncate">{meta.detail}</p>
      )}
      <div className="space-y-0.5 pt-0.5">
        {payload.map((entry, idx) => (
          <div key={`${entry.name || "metric"}_${idx}`} className="flex items-center justify-between gap-4 tabular-nums">
            <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-sm shrink-0"
                style={{ backgroundColor: entry.color || "#38bdf8" }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {entry.value}
              {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiHubDashboard({
  downloads,
  history,
  bookmarks,
  queryMetrics,
  loadedCatalogItems,
  onRunBenchmarkQuery,
  onOpenTab,
  onClearMetrics,
}: AiHubDashboardProps) {
  const [benchTarget, setBenchTarget] = useState<"all" | "papers" | "models" | "datasets">("all");
  const [benchQuery, setBenchQuery] = useState("");
  const [runningBench, setRunningBench] = useState(false);

  const todayIso = getLocalIsoDate();

  // 1. Query inference latency KPIs and chart data
  const latencySummary = useMemo(() => {
    if (queryMetrics.length === 0) {
      return { avgMs: 0, minMs: 0, maxMs: 0, lastMs: 0, totalResults: 0 };
    }
    const values = queryMetrics.map((m) => m.latencyMs);
    const sum = values.reduce((acc, v) => acc + v, 0);
    const totalResults = queryMetrics.reduce((acc, m) => acc + m.resultCount, 0);
    return {
      avgMs: Math.round(sum / values.length),
      minMs: Math.min(...values),
      maxMs: Math.max(...values),
      lastMs: queryMetrics[0]?.latencyMs ?? 0,
      totalResults,
    };
  }, [queryMetrics]);

  const latencyChartData = useMemo(() => {
    return [...queryMetrics]
      .slice(0, 18)
      .reverse()
      .map((m, index) => ({
        seq: `#${index + 1}`,
        latencyMs: m.latencyMs,
        results: m.resultCount,
        detail: `${TAB_LABELS[m.tab]} · ${m.query ? `"${m.query}"` : "Catálogo"} (${m.resultCount} res)`,
      }));
  }, [queryMetrics]);

  // 2. Daily Papers & packages downloaded activity chart (7-day window + any older dates present)
  const downloadActivityData = useMemo(() => {
    const dayMap = new Map<string, { isoDate: string; papersPdf: number; otrosPaquetes: number }>();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const iso = getLocalIsoDate(d);
      dayMap.set(iso, { isoDate: iso, papersPdf: 0, otrosPaquetes: 0 });
    }

    for (const dl of downloads) {
      const iso = dl.isoDate || todayIso;
      const existing = dayMap.get(iso) || { isoDate: iso, papersPdf: 0, otrosPaquetes: 0 };
      const isPaper = dl.kind === "paper" || dl.format.toLowerCase() === ".pdf" || Boolean(dl.arxivId);
      if (isPaper) {
        existing.papersPdf += 1;
      } else {
        existing.otrosPaquetes += 1;
      }
      dayMap.set(iso, existing);
    }

    return Array.from(dayMap.values())
      .sort((a, b) => a.isoDate.localeCompare(b.isoDate))
      .map((entry) => ({
        dateLabel: formatShortDay(entry.isoDate),
        isoDate: entry.isoDate,
        papersPdf: entry.papersPdf,
        otrosPaquetes: entry.otrosPaquetes,
        detail: `${entry.papersPdf} Daily Papers (.pdf) · ${entry.otrosPaquetes} paquetes`,
      }));
  }, [downloads, todayIso]);

  const paperStats = useMemo(() => {
    const paperDownloads = downloads.filter(
      (dl) => dl.kind === "paper" || dl.format.toLowerCase() === ".pdf" || Boolean(dl.arxivId)
    );
    const todayCount = paperDownloads.filter((dl) => (dl.isoDate || todayIso) === todayIso).length;
    const viewedPapers = history.filter((item) => item.kind === "paper").length;
    return {
      downloadedCount: paperDownloads.length,
      todayCount,
      viewedCount: viewedPapers,
    };
  }, [downloads, history, todayIso]);

  // 3. Model usage metrics across history, bookmarks, downloads, and loaded catalog items
  const modelUsageStats = useMemo(() => {
    const allTracked = new Map<string, AiHubItem>();
    for (const item of [...loadedCatalogItems, ...history, ...bookmarks]) {
      if (!allTracked.has(item.id)) {
        allTracked.set(item.id, item);
      }
    }
    const uniqueItems = Array.from(allTracked.values());
    const modelsCount = uniqueItems.filter((item) => item.kind === "model").length;
    const datasetsCount = uniqueItems.filter((item) => item.kind === "dataset").length;
    const spacesCount = uniqueItems.filter((item) => item.kind === "space").length;
    const inspectedModels = history.filter((item) => item.kind === "model" || item.kind === "dataset").length;
    const bookmarkedModels = bookmarks.filter((item) => item.kind === "model" || item.kind === "dataset").length;
    const modelPackages = downloads.filter(
      (dl) => dl.format === ".safetensors" || dl.format === ".parquet" || dl.kind === "model" || dl.kind === "dataset"
    ).length;

    // Resource usage breakdown chart data (counts from real local interactions + catalog)
    const resourceChartData = [
      {
        recurso: "Daily Papers",
        explorado: history.filter((i) => i.kind === "paper").length,
        guardado: bookmarks.filter((i) => i.kind === "paper").length + paperStats.downloadedCount,
      },
      {
        recurso: "Modelos IA",
        explorado: history.filter((i) => i.kind === "model").length,
        guardado:
          bookmarks.filter((i) => i.kind === "model").length +
          downloads.filter((d) => d.kind === "model" || d.format === ".safetensors").length,
      },
      {
        recurso: "Datasets",
        explorado: history.filter((i) => i.kind === "dataset").length,
        guardado:
          bookmarks.filter((i) => i.kind === "dataset").length +
          downloads.filter((d) => d.kind === "dataset" || d.format === ".parquet").length,
      },
      {
        recurso: "Spaces",
        explorado: history.filter((i) => i.kind === "space").length,
        guardado:
          bookmarks.filter((i) => i.kind === "space").length +
          downloads.filter((d) => d.kind === "space" || d.format === ".zip").length,
      },
    ];

    // Tag distribution across tracked models/datasets
    const tagCounts = new Map<string, number>();
    for (const item of uniqueItems) {
      if (item.kind === "model" || item.kind === "dataset") {
        for (const tag of item.tags.slice(0, 3)) {
          const clean = tag.trim();
          if (!clean) continue;
          tagCounts.set(clean, (tagCounts.get(clean) || 0) + 1);
        }
      }
    }
    const topTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const hasAnyResourceActivity = resourceChartData.some((r) => r.explorado > 0 || r.guardado > 0);

    return {
      modelsCount,
      datasetsCount,
      spacesCount,
      inspectedModels,
      bookmarkedModels,
      modelPackages,
      resourceChartData,
      hasAnyResourceActivity,
      topTags,
    };
  }, [loadedCatalogItems, history, bookmarks, downloads, paperStats.downloadedCount]);

  const handleRunLiveMeasurement = async () => {
    setRunningBench(true);
    try {
      if (benchTarget === "all") {
        await onRunBenchmarkQuery("papers", benchQuery);
        await onRunBenchmarkQuery("models", benchQuery);
        await onRunBenchmarkQuery("datasets", benchQuery);
      } else {
        await onRunBenchmarkQuery(benchTarget, benchQuery);
      }
    } finally {
      setRunningBench(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Panel Header + Live Query Benchmark Bar */}
      <section className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600 dark:text-sky-400" />
              Panel de Control del Hub IA
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Telemetría local en tiempo real: uso de modelos abiertos, latencia medida por consulta (ms) y actividad de Daily Papers descargados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {queryMetrics.length > 0 && (
              <button
                type="button"
                onClick={onClearMetrics}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar métricas
              </button>
            )}
          </div>
        </div>

        {/* Live Latency Benchmark Runner */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label htmlFor="aihub-bench-target" className="text-xs font-semibold text-slate-700 dark:text-sky-200 whitespace-nowrap">
            Medir latencia real:
          </label>
          <select
            id="aihub-bench-target"
            value={benchTarget}
            onChange={(e) => setBenchTarget(e.target.value as "all" | "papers" | "models" | "datasets")}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
          >
            <option value="all">Papers + Modelos + Datasets</option>
            <option value="papers">Solo Daily Papers</option>
            <option value="models">Solo Modelos IA</option>
            <option value="datasets">Solo Datasets</option>
          </select>

          <input
            type="text"
            value={benchQuery}
            onChange={(e) => setBenchQuery(e.target.value)}
            placeholder="Término opcional (ej. qwen, vision, reasoning)..."
            className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
          />

          <button
            type="button"
            disabled={runningBench}
            onClick={() => void handleRunLiveMeasurement()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {runningBench ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            {runningBench ? "Midiendo..." : "Ejecutar consulta"}
          </button>
        </div>
      </section>

      {/* Top 4 KPI Metrics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Uso de modelos y datasets</span>
            <Cpu className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {modelUsageStats.inspectedModels + modelUsageStats.modelPackages}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {modelUsageStats.modelsCount} modelos en caché · {modelUsageStats.bookmarkedModels} marcados · {modelUsageStats.modelPackages} paquetes
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tiempo medio de inferencia</span>
            <Gauge className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {queryMetrics.length > 0 ? `${latencySummary.avgMs} ms` : "—"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {queryMetrics.length > 0
              ? `Mín ${latencySummary.minMs} ms · Máx ${latencySummary.maxMs} ms`
              : "Sin consultas medidas aún"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Daily Papers descargados</span>
            <Newspaper className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {paperStats.downloadedCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {paperStats.todayCount} hoy · {paperStats.viewedCount} abiertos en visor PDF
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Consultas al catálogo</span>
            <Activity className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {queryMetrics.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {latencySummary.totalResults} elementos indexados · Última {latencySummary.lastMs} ms
          </p>
        </div>
      </section>

      {/* Primary Charts Row: Daily Papers Activity & Query Inference Latency */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Papers Downloaded Activity (Recharts BarChart) */}
        <div className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Actividad de Daily Papers descargados
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Descargas por día en almacenamiento local (.pdf vs. paquetes .safetensors / .parquet)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab("papers")}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Explorar Papers
            </button>
          </div>

          {downloads.length === 0 ? (
            <div className="h-[250px] rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center px-6 gap-3">
              <Download className="w-6 h-6 text-slate-400 dark:text-sky-400/70" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  Aún no hay descargas de Daily Papers registradas
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                  Descarga un artículo ArXiv (.pdf) o un archivo de modelo para visualizar tu historial diario en el gráfico.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenTab("papers")}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                Ir a Daily Papers
              </button>
            </div>
          ) : (
            <div className="h-[250px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={downloadActivityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomChartTooltip />} cursor={{ fill: "rgba(56, 189, 248, 0.08)" }} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="papersPdf"
                    name="Daily Papers (.pdf)"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="otrosPaquetes"
                    name="Modelos / Datasets"
                    fill="#38bdf8"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Query Inference Time (Recharts AreaChart) */}
        <div className="lg:col-span-5 min-w-0 rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Tiempo de inferencia de consultas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latencia medida en milisegundos (ms) por petición al Hub
              </p>
            </div>
            {queryMetrics.length > 0 && (
              <span className="text-xs font-mono font-semibold text-blue-600 dark:text-sky-400 tabular-nums">
                Prom {latencySummary.avgMs} ms
              </span>
            )}
          </div>

          {queryMetrics.length === 0 ? (
            <div className="h-[250px] rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center px-6 gap-3">
              <Gauge className="w-6 h-6 text-slate-400 dark:text-sky-400/70" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  Sin muestras de latencia registradas
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ejecuta una consulta en vivo para medir el tiempo de respuesta real del Hub IA.
                </p>
              </div>
              <button
                type="button"
                disabled={runningBench}
                onClick={() => void handleRunLiveMeasurement()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                Medir ahora
              </button>
            </div>
          ) : (
            <div className="h-[250px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={latencyChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aihubLatencyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
                  <XAxis
                    dataKey="seq"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                    unit=" ms"
                  />
                  <Tooltip content={<CustomChartTooltip unit=" ms" />} />
                  <Area
                    type="monotone"
                    dataKey="latencyMs"
                    name="Latencia"
                    stroke="#0ea5e9"
                    strokeWidth={2.2}
                    fill="url(#aihubLatencyFill)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Secondary Row: Model & Category Usage + Recent Inference Log */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Model & Resource Usage Breakdown (Recharts) */}
        <div className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Métricas de uso de modelos y recursos
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparativa entre elementos inspeccionados en historial y guardados/descargados localmente
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab("models")}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Ver Modelos IA
            </button>
          </div>

          {!modelUsageStats.hasAnyResourceActivity ? (
            <div className="h-[220px] rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center px-6 gap-3">
              <Cpu className="w-6 h-6 text-slate-400 dark:text-sky-400/70" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  Aún no has inspeccionado ni guardado modelos o datasets
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                  Abre archivos de un modelo (.safetensors), lee un Daily Paper o guarda un marcador para registrar su actividad de uso.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenTab("models")}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                Explorar Modelos IA
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-[210px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={modelUsageStats.resourceChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
                    <XAxis
                      dataKey="recurso"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomChartTooltip />} cursor={{ fill: "rgba(56, 189, 248, 0.08)" }} />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar
                      dataKey="explorado"
                      name="Consultados (Historial)"
                      fill="#6366f1"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={32}
                    />
                    <Bar
                      dataKey="guardado"
                      name="Marcados y Descargados"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {modelUsageStats.topTags.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-sky-200">
                    Familias activas en caché:
                  </span>
                  {modelUsageStats.topTags.map(([tag, count]) => (
                    <span key={tag} className="font-mono tabular-nums">
                      {tag} ({count})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Recent Query Latency Log Table */}
        <div className="lg:col-span-5 min-w-0 rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Registro reciente de consultas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Últimas peticiones ejecutadas en el dispositivo
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {queryMetrics.length} total
            </span>
          </div>

          {queryMetrics.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No hay consultas registradas en esta sesión.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {queryMetrics.slice(0, 7).map((metric) => {
                const speedTone =
                  metric.latencyMs <= 500
                    ? "text-emerald-600 dark:text-emerald-400"
                    : metric.latencyMs <= 1400
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-rose-600 dark:text-rose-400";
                return (
                  <div key={metric.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {TAB_LABELS[metric.tab]}
                        {metric.query ? ` · "${metric.query}"` : " · Catálogo"}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {metric.timestamp} · {metric.resultCount} resultados
                      </p>
                    </div>
                    <span className={`text-xs font-mono font-bold tabular-nums shrink-0 ${speedTone}`}>
                      {metric.latencyMs} ms
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
