import { useMemo, useState } from "react";
import {
  Code2,
  Download,
  ExternalLink,
  History,
  Loader2,
  Monitor,
  Plus,
  RefreshCw,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
} from "lucide-react";
import { GroundingSource } from "../types";
import { StudioAppProject, StudioCheckpoint, StudioFilesMap } from "../types/studio";
import { bundleStudioFiles } from "../utils/previewBundle";

interface StudioWorkspaceProps {
  activeApp: StudioAppProject;
  checkpoints: StudioCheckpoint[];
  onUpdateFiles: (files: StudioFilesMap, checkpointLabel?: string) => void;
  onRestoreCheckpoint: (checkpoint: StudioCheckpoint) => void;
  onOpenPlatformFunctions: () => void;
}

export function StudioWorkspace({
  activeApp,
  checkpoints,
  onUpdateFiles,
  onRestoreCheckpoint,
  onOpenPlatformFunctions,
}: StudioWorkspaceProps) {
  const [prompt, setPrompt] = useState("");
  const [thinkingLevel, setThinkingLevel] = useState<"LOW" | "MEDIUM" | "XHIGH">("MEDIUM");
  const [useSearch, setUseSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<
    Array<{ id: string; role: "user" | "model"; text: string; sources?: GroundingSource[] }>
  >([
    {
      id: "st-welcome",
      role: "model",
      text: `Estás editando «${activeApp.name}». Describe qué cambios o nuevas pantallas deseas y los archivos se actualizarán automáticamente en la vista previa.`,
    },
  ]);

  const [rightTab, setRightTab] = useState<"preview" | "files" | "checkpoints">("preview");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewKey, setPreviewKey] = useState(0);

  const fileNames = useMemo(() => Object.keys(activeApp.files), [activeApp.files]);
  const [selectedFile, setSelectedFile] = useState<string>(fileNames[0] || "index.html");
  const [newFileName, setNewFileName] = useState("");

  const bundledHtml = useMemo(() => bundleStudioFiles(activeApp.files), [activeApp.files]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    const text = prompt.trim();
    setPrompt("");
    setError(null);
    setLoading(true);
    setHistory((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text }]);

    try {
      const res = await fetch("/api/studio/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          files: activeApp.files,
          thinkingLevel,
          useSearch,
          language: "Español",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo actualizar el proyecto.");

      onUpdateFiles(data.files as StudioFilesMap, text.slice(0, 48));
      setPreviewKey((k) => k + 1);
      setHistory((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: "model",
          text: data.reply || "Archivos actualizados correctamente.",
          sources: data.sources || [],
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar código.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportHtml = () => {
    const blob = new Blob([bundledHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeApp.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "sistemobile-app"}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const currentFilePath = activeApp.files[selectedFile] !== undefined ? selectedFile : fileNames[0] || "index.html";

  return (
    <div className="space-y-6">
      {/* Studio Top Strip */}
      <section className="rounded-3xl border border-slate-200 dark:border-sky-400/35 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-sky-300 tabular-nums">
            Estudio Conversacional · {fileNames.length} archivos · Guardado automático activo
          </p>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">
            {activeApp.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPlatformFunctions}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-sky-400/40 text-xs font-semibold text-slate-700 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Mis Apps, GitHub y Diagnóstico
          </button>
          <button
            type="button"
            onClick={handleExportHtml}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Exportar web
          </button>
        </div>
      </section>

      {/* Main 2-Column Studio Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Conversational AI Builder */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              Chat de desarrollo
            </span>

            <div className="flex items-center gap-2">
              <select
                value={thinkingLevel}
                onChange={(e) => setThinkingLevel(e.target.value as "LOW" | "MEDIUM" | "XHIGH")}
                aria-label="Nivel de razonamiento"
                className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="LOW">Baja latencia</option>
                <option value="MEDIUM">Equilibrado</option>
                <option value="XHIGH">Pensamiento elevado</option>
              </select>

              <button
                type="button"
                onClick={() => setUseSearch((s) => !s)}
                className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  useSearch
                    ? "border-blue-600 bg-blue-50 dark:bg-sky-950/50 text-blue-700 dark:text-sky-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                Búsqueda Web
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl p-3.5 text-xs leading-relaxed space-y-2 ${
                  item.role === "user"
                    ? "bg-blue-600 text-white ml-6"
                    : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4"
                }`}
              >
                <p className="whitespace-pre-line">{item.text}</p>
                {item.sources && item.sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.sources.slice(0, 3).map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline flex items-center gap-1"
                      >
                        <span className="truncate max-w-[140px]">{src.title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="rounded-2xl p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                Generando archivos y actualizando vista previa...
              </div>
            )}
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <form onSubmit={handleGenerate} className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ej. Agrega un contador de presupuesto con categorías y botón para limpiar..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white resize-none focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="w-full min-h-[44px] rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Construir en estudio
            </button>
          </form>
        </section>

        {/* Right: Sandboxed Live Preview / Files Editor / Checkpoints */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setRightTab("preview")}
                className={`min-h-[38px] px-3.5 py-1 text-xs font-semibold rounded-lg ${
                  rightTab === "preview"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Vista previa
              </button>
              <button
                type="button"
                onClick={() => setRightTab("files")}
                className={`min-h-[38px] px-3.5 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 ${
                  rightTab === "files"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Archivos
              </button>
              <button
                type="button"
                onClick={() => setRightTab("checkpoints")}
                className={`min-h-[38px] px-3.5 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 ${
                  rightTab === "checkpoints"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Puntos ({checkpoints.length})
              </button>
            </div>

            {rightTab === "preview" && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  aria-label="Vista escritorio"
                  className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center ${
                    viewport === "desktop" ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("tablet")}
                  aria-label="Vista tableta"
                  className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center ${
                    viewport === "tablet" ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  aria-label="Vista móvil"
                  className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center ${
                    viewport === "mobile" ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewKey((k) => k + 1)}
                  aria-label="Recargar vista previa"
                  className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {rightTab === "preview" && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 flex justify-center">
              <iframe
                key={previewKey}
                title="Vista previa de la aplicación"
                sandbox="allow-scripts"
                srcDoc={bundledHtml}
                className={`h-[440px] rounded-xl bg-white border border-slate-200 dark:border-slate-800 transition-all ${
                  viewport === "mobile"
                    ? "w-[360px]"
                    : viewport === "tablet"
                    ? "w-[560px]"
                    : "w-full"
                }`}
              />
            </div>
          )}

          {rightTab === "files" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {fileNames.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedFile(name)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-mono ${
                        currentFilePath === name
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = newFileName.trim().replace(/^\/+/, "");
                    if (!clean) return;
                    onUpdateFiles({ ...activeApp.files, [clean]: "" });
                    setSelectedFile(clean);
                    setNewFileName("");
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="nuevo.js"
                    className="min-h-[36px] w-28 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    aria-label="Crear archivo"
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  {fileNames.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const copy = { ...activeApp.files };
                        delete copy[currentFilePath];
                        onUpdateFiles(copy);
                        setSelectedFile(Object.keys(copy)[0] || "index.html");
                      }}
                      aria-label="Eliminar archivo actual"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>
              </div>

              <textarea
                rows={16}
                value={activeApp.files[currentFilePath] ?? ""}
                onChange={(e) =>
                  onUpdateFiles({
                    ...activeApp.files,
                    [currentFilePath]: e.target.value,
                  })
                }
                className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-sky-100 text-xs font-mono leading-relaxed focus:outline-none focus:border-sky-400"
              />
            </div>
          )}

          {rightTab === "checkpoints" && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {checkpoints.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Los puntos de control se crean automáticamente cuando el estudio o el chatbot actualizan tu app.
                </p>
              ) : (
                checkpoints.map((cp) => (
                  <div key={cp.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{cp.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{cp.timestamp}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRestoreCheckpoint(cp)}
                      className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Restaurar
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
