import { useEffect, useState } from "react";
import { User } from "firebase/auth";
import {
  AlertCircle,
  Bell,
  Bot,
  BookOpen,
  Check,
  Cloud,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FolderGit2,
  FolderPlus,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Pencil,
  RotateCcw,
  Send,
  Smartphone,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { MsnInboxMessage, MsnNotificationSettings } from "../types";
import { StudioAppProject, StudioDiagnosisResult, StudioFilesMap } from "../types/studio";
import { PWAInstallButton } from "./PWAInstallControls";

interface PlatformFunctionsModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  apps: StudioAppProject[];
  activeAppId: string;
  cloudSaving: boolean;
  onSelectApp: (id: string) => void;
  onCreateApp: (name: string, description: string) => void;
  onRenameApp: (id: string, nextName: string) => void;
  onDeleteApp: (id: string) => void;
  onUpdateAppGithub: (id: string, repoName: string, repoUrl: string) => void;
  onRestoreFiles: (files: StudioFilesMap, label: string) => void;
  onOpenStudio: () => void;
  onOpenAiHub: () => void;
  onOpenAiStudioMobile: () => void;
  onOpenStartPage?: () => void;
  msnSettings: MsnNotificationSettings;
  msnMessages: MsnInboxMessage[];
  onToggleMsnSubscribe: (email: string, topics: string[]) => Promise<void>;
  onSendSupportAi: (question: string) => Promise<void>;
  onMarkMessageRead: (id: string) => void;
}

export function PlatformFunctionsModal({
  open,
  onClose,
  user,
  authLoading,
  authError,
  onSignInGoogle,
  onSignOutGoogle,
  apps,
  activeAppId,
  cloudSaving,
  onSelectApp,
  onCreateApp,
  onRenameApp,
  onDeleteApp,
  onUpdateAppGithub,
  onRestoreFiles,
  onOpenStudio,
  onOpenAiHub,
  onOpenAiStudioMobile,
  onOpenStartPage,
  msnSettings,
  msnMessages,
  onToggleMsnSubscribe,
  onSendSupportAi,
  onMarkMessageRead,
}: PlatformFunctionsModalProps) {
  const activeApp = apps.find((a) => a.id === activeAppId) || apps[0];
  const [activeLine, setActiveLine] = useState<"line1" | "line2" | "line3" | "line4" | null>(null);

  // Line 1: New/Rename App & GitHub Sync
  const [newAppName, setNewAppName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [ghRepo, setGhRepo] = useState(
    (activeApp?.githubRepo || activeApp?.name || "mi-app-sistemobile")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
  );
  const [ghPrivate, setGhPrivate] = useState(false);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);
  const [ghSuccessUrl, setGhSuccessUrl] = useState<string | null>(activeApp?.githubUrl || null);

  // Line 3: Diagnostic & Restoration Chatbot
  const [diagQuestion, setDiagQuestion] = useState("");
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagError, setDiagError] = useState<string | null>(null);
  const [diagResult, setDiagResult] = useState<StudioDiagnosisResult | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const [exportedLogNotice, setExportedLogNotice] = useState(false);

  // Line 4: Messaging Push & msncorreodigital AI Support
  const [msnEmailInput, setMsnEmailInput] = useState(msnSettings.email || "msn@msn.com");
  const [msnTopics, setMsnTopics] = useState<string[]>(msnSettings.topics);
  const [msnSaving, setMsnSaving] = useState(false);
  const [supportPrompt, setSupportPrompt] = useState("");
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState<string | null>(null);

  useEffect(() => {
    setMsnEmailInput(msnSettings.email || "msn@msn.com");
    setMsnTopics(msnSettings.topics);
  }, [msnSettings.email, msnSettings.topics]);

  useEffect(() => {
    if (activeApp) {
      setGhRepo(
        (activeApp.githubRepo || activeApp.name || "mi-app-sistemobile")
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, "-")
      );
      setGhSuccessUrl(activeApp.githubUrl || null);
    }
  }, [activeApp]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSyncGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApp) return;
    setGhLoading(true);
    setGhError(null);
    try {
      const res = await fetch("/api/github/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoName: ghRepo,
          description: activeApp.description,
          isPrivate: ghPrivate,
          files: activeApp.files,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo subir el repositorio a GitHub.");
      setGhSuccessUrl(data.repoUrl);
      onUpdateAppGithub(activeApp.id, data.repoName, data.repoUrl);
    } catch (err) {
      setGhError(err instanceof Error ? err.message : "Error de conexión con GitHub.");
    } finally {
      setGhLoading(false);
    }
  };

  const handleDiagnose = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeApp) return;
    setDiagLoading(true);
    setDiagError(null);
    setRestoredNotice(false);
    try {
      const res = await fetch("/api/studio/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: diagQuestion,
          files: activeApp.files,
          appName: activeApp.name,
          language: "Español",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo diagnosticar la app.");
      setDiagResult(data as StudioDiagnosisResult);
    } catch (err) {
      setDiagError(err instanceof Error ? err.message : "Error al diagnosticar.");
    } finally {
      setDiagLoading(false);
    }
  };

  const handleCopyRestoration = async () => {
    if (!diagResult?.restoredHtml) return;
    try {
      await navigator.clipboard.writeText(diagResult.restoredHtml);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleApplyRestoration = () => {
    if (!diagResult?.restoredFiles) return;
    onRestoreFiles(diagResult.restoredFiles, "Restauración automática desde Chatbot");
    setRestoredNotice(true);
  };

  const handleExportErrorLogJson = () => {
    if (!diagResult || !activeApp) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: "Sistemobile Studio Diagnostic",
      app: {
        id: activeApp.id,
        name: activeApp.name,
        description: activeApp.description,
        filesInspected: Object.entries(activeApp.files).map(([filePath, content]) => ({
          path: filePath,
          bytes: content.length,
          lines: content.split("\n").length,
        })),
      },
      queryAsked: diagQuestion.trim() || "Auditoría completa del sistema y diseño",
      diagnosis: {
        summary: diagResult.summary,
        errorsFoundCount: diagResult.errorsFound.length,
        errorsFound: diagResult.errorsFound,
        missingFeaturesCount: diagResult.missingFeatures.length,
        missingFeatures: diagResult.missingFeatures,
        restorationGenerated: Boolean(diagResult.restoredHtml),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = activeApp.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "proyecto";
    link.href = url;
    link.download = `sistemobile-error-log-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setExportedLogNotice(true);
    window.setTimeout(() => setExportedLogNotice(false), 2200);
  };

  const toggleTopic = (topic: string) => {
    setMsnTopics((prev) => (prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]));
  };

  const handleSubscribeMsn = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsnSaving(true);
    setSupportError(null);
    try {
      await onToggleMsnSubscribe(msnEmailInput.trim() || "msn@msn.com", msnTopics);
    } catch (err) {
      setSupportError(err instanceof Error ? err.message : "No se pudo actualizar la suscripción.");
    } finally {
      setMsnSaving(false);
    }
  };

  const handleAskSupportAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportPrompt.trim() || supportLoading) return;
    const text = supportPrompt.trim();
    setSupportPrompt("");
    setSupportLoading(true);
    setSupportError(null);
    try {
      await onSendSupportAi(text);
    } catch (err) {
      setSupportError(err instanceof Error ? err.message : "Error al contactar con soportedigital@msndigital.com.");
    } finally {
      setSupportLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="platform-functions-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] rounded-3xl border border-slate-200 dark:border-sky-400/40 bg-white dark:bg-slate-950 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-sky-400/25 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-sky-300">
              Sistemobile Studio · {cloudSaving ? "Guardando en la nube..." : "Autoguardado y caché offline activos"}
            </p>
            <h2
              id="platform-functions-title"
              className="text-lg md:text-xl font-bold text-slate-900 dark:text-white"
            >
              Cuadro de Funciones de la Plataforma
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            {onOpenStartPage && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStartPage();
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/10 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Inicio SXcnet
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAiStudioMobile();
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-sky-400/40 text-xs font-semibold text-slate-700 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              AIStudio Móvil
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAiHub();
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-sky-400/40 text-xs font-semibold text-slate-700 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              Hub IA y PDF
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStudio();
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Code2 className="w-4 h-4" />
              Abrir Estudio
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar cuadro de funciones"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Button Menu & Panels */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 4 Main Function Panel Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                id: "line1" as const,
                label: "L.1 mis apps y GitHb",
                icon: FolderGit2,
              },
              {
                id: "line2" as const,
                label: "Línea 2 · Sincronizar cuenta",
                icon: Cloud,
              },
              {
                id: "line3" as const,
                label: "Diagnóstico",
                icon: Bot,
              },
              {
                id: "line4" as const,
                label: "Notificación push y msndigital",
                icon: Bell,
              },
            ].map((item) => {
              const Icon = item.icon;
              const isOpen = activeLine === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLine((prev) => (prev === item.id ? null : item.id))}
                  aria-expanded={isOpen}
                  className={`min-h-[60px] p-3.5 rounded-2xl border text-left transition-colors flex items-center justify-between gap-2.5 ${
                    isOpen
                      ? "border-blue-600 dark:border-sky-400 bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 shadow-sm"
                      : "border-slate-200 dark:border-sky-400/35 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white hover:border-blue-500 dark:hover:border-sky-400"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isOpen ? "text-current" : "text-blue-600 dark:text-sky-400"
                      }`}
                    />
                    <span className="text-xs font-bold leading-snug">{item.label}</span>
                  </div>
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      isOpen ? "opacity-90" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {isOpen ? "Abierto" : "Abrir"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* LÍNEA 1: MIS APPS + GITHUB */}
          {activeLine === "line1" && (
          <section className="rounded-2xl border border-slate-200 dark:border-sky-400/30 bg-slate-50 dark:bg-slate-900/80 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  Línea 1 · Mis Apps (Autoguardadas) y GitHub
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Aplicaciones creadas en tu estudio e inyección de repositorio
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveLine(null)}
                  aria-label="Cerrar Línea 1"
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newAppName.trim()) return;
                  onCreateApp(newAppName.trim(), "Aplicación creada en Sistemobile Studio");
                  setNewAppName("");
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  placeholder="Nueva app..."
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Crear app
                </button>
              </form>

            {/* Apps Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {apps.map((app) => {
                const isActive = app.id === activeApp?.id;
                const isEditing = editingId === app.id;
                return (
                  <div
                    key={app.id}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? "border-blue-600 dark:border-sky-400 bg-white dark:bg-slate-950"
                        : "border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/60"
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingName.trim()) onRenameApp(app.id, editingName.trim());
                          setEditingId(null);
                        }}
                        className="flex items-center gap-2 flex-1"
                      >
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                        <button
                          type="submit"
                          className="min-h-[36px] px-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                        >
                          OK
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectApp(app.id)}
                        className="flex-1 text-left min-w-0 min-h-[40px]"
                      >
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {app.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {Object.keys(app.files).length} archivos ·{" "}
                          {isActive ? "Activa en Estudio" : "Clic para seleccionar"}
                        </p>
                      </button>
                    )}

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(app.id);
                          setEditingName(app.name);
                        }}
                        aria-label="Renombrar app"
                        className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {apps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteApp(app.id)}
                          aria-label="Eliminar app"
                          className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* GitHub Sync Form */}
            <form
              onSubmit={handleSyncGithub}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-sky-200 flex items-center gap-1.5">
                  <FolderGit2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Vincular y subir «{activeApp?.name}» a GitHub
                </span>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ghPrivate}
                    onChange={(e) => setGhPrivate(e.target.checked)}
                    className="rounded"
                  />
                  Repositorio privado
                </label>
              </div>

              <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-100 leading-relaxed">
                <strong>Seguridad:</strong> nunca pegues tokens PAT ni claves dentro de la app. La sincronización con GitHub utiliza únicamente la variable de entorno segura <code className="font-mono">GITHUB_TOKEN</code> en el servidor.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={ghRepo}
                  onChange={(e) => setGhRepo(e.target.value)}
                  placeholder="nombre-del-repositorio"
                  className="sm:col-span-8 min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={ghLoading}
                  className="sm:col-span-4 min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {ghLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderGit2 className="w-3.5 h-3.5" />}
                  Vincular y Subir
                </button>
              </div>

              {ghError && <p className="text-xs text-rose-600 dark:text-rose-400">{ghError}</p>}

              {ghSuccessUrl && (
                <div className="flex items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300 pt-1">
                  <span>Repositorio sincronizado en GitHub:</span>
                  <a
                    href={ghSuccessUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono underline flex items-center gap-1"
                  >
                    {ghSuccessUrl}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </form>
          </section>
          )}

          {/* LÍNEA 2: ACCESO A CUENTA DE GOOGLE */}
          {activeLine === "line2" && (
          <section className="rounded-2xl border border-slate-200 dark:border-sky-400/30 bg-slate-50 dark:bg-slate-900/80 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  Línea 2 · Acceso a la Cuenta de Google
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Plataforma individual en la nube por cuenta
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Cada cuenta de Google tiene su propio espacio aislado en Firestore para guardar sus ideas de desarrollo automáticamente.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {user ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2.5">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || "Usuario Google"}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-sky-400/50"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                          {(user.displayName || user.email || "U").slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="text-left">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {user.displayName || "Cuenta Google"}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Cloud className="w-3 h-3 text-emerald-500" />
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onSignOutGoogle}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Salir
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={onSignInGoogle}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                    Acceder con Cuenta de Google
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveLine(null)}
                  aria-label="Cerrar Línea 2"
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {authError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {authError}
              </p>
            )}
          </section>
          )}

          {/* LÍNEA 3: CHATBOT DE DIAGNÓSTICO Y RESTAURACIÓN DE SISTEMA Y DISEÑO */}
          {activeLine === "line3" && (
          <section className="rounded-2xl border border-slate-200 dark:border-sky-400/30 bg-slate-50 dark:bg-slate-900/80 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  Línea 3 · Chatbot de Diagnóstico y Restauración
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Bot className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Detector de errores del sistema, faltantes y archivo de restauración
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Inspecciona el código de «{activeApp?.name}», detalla qué falta para que sirva adecuadamente y genera un archivo completo para copiar, pegar o restablecer el diseño.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLine(null)}
                aria-label="Cerrar Línea 3"
                className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDiagnose} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={diagQuestion}
                onChange={(e) => setDiagQuestion(e.target.value)}
                placeholder="Describe un error o deja vacío para auditoría completa..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={diagLoading}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {diagLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wrench className="w-4 h-4" />}
                Analizar y generar restauración
              </button>
            </form>

            {diagError && <p className="text-xs text-rose-600 dark:text-rose-400">{diagError}</p>}

            {diagResult && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-4">
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                  {diagResult.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Errores del sistema detectados
                    </p>
                    {diagResult.errorsFound.length === 0 ? (
                      <p className="text-emerald-600 dark:text-emerald-400">Sin errores críticos encontrados.</p>
                    ) : (
                      <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                        {diagResult.errorsFound.map((errItem, i) => (
                          <li key={i}>{errItem}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Mejoras y elementos faltantes
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {diagResult.missingFeatures.map((feat, i) => (
                        <li key={i}>{feat}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {diagResult && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-sky-200">
                        Archivo de restauración y registro histórico de diagnóstico
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportErrorLogJson}
                          className="min-h-[38px] px-3 rounded-lg border border-blue-200 dark:border-sky-400/40 bg-blue-50/70 dark:bg-sky-950/50 text-xs font-semibold text-blue-700 dark:text-sky-200 hover:bg-blue-100 dark:hover:bg-sky-900/60 flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Exportar log de errores
                        </button>
                        {diagResult.restoredHtml && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleCopyRestoration()}
                              className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
                            >
                              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                              {copiedCode ? "Copiado" : "Copiar archivo"}
                            </button>
                            <button
                              type="button"
                              onClick={handleApplyRestoration}
                              className="min-h-[38px] px-3.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1.5"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Restablecer diseño ahora
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {diagResult.restoredHtml && (
                      <pre className="rounded-xl bg-slate-950 text-sky-200 p-3 text-[11px] font-mono overflow-x-auto max-h-44 border border-slate-800">
                        {diagResult.restoredHtml}
                      </pre>
                    )}

                    {exportedLogNotice && (
                      <p className="text-xs text-blue-600 dark:text-sky-300">
                        Log de errores exportado en formato JSON como referencia histórica.
                      </p>
                    )}

                    {restoredNotice && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        Diseño restaurado en «{activeApp?.name}» y punto de control guardado.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
          )}

          {/* LÍNEA 4: NOTIFICACIONES PUSH (MESSAGING) & MSNCORREODIGITAL + SOPORTE IA */}
          {activeLine === "line4" && (
          <section className="rounded-2xl border border-slate-200 dark:border-sky-400/30 bg-slate-50 dark:bg-slate-900/80 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  Línea 4 · Notificaciones Push (Firebase Messaging) y msncorreodigital
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Suscripción a alertas de seguridad, actualizaciones en la nube y soporte IA
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Conecta tu cuenta oficial del ecosistema (titular <span className="font-mono">msn@msn.com</span> · creador <span className="font-mono">skner18@gmail.com</span>) con soporte técnico inteligente en <span className="font-mono">soportedigital@msndigital.com</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLine(null)}
                aria-label="Cerrar Línea 4"
                className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubscribeMsn(e)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-7 flex items-center gap-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 min-h-[42px]">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <input
                    type="email"
                    value={msnEmailInput}
                    onChange={(e) => setMsnEmailInput(e.target.value)}
                    placeholder="msn@msn.com"
                    className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={msnSaving}
                  className="sm:col-span-5 min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {msnSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />}
                  {msnSettings.subscribed ? "Actualizar suscripción Push" : "Suscribirse a msncorreodigital"}
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-300">
                {[
                  { id: "security_alerts", label: "Alertas de seguridad" },
                  { id: "cloud_app_updates", label: "Actualizaciones apps en la nube" },
                  { id: "msncorreodigital_inbox", label: "Bandeja msncorreodigital" },
                  { id: "ai_support", label: "Soporte IA (soportedigital@msndigital.com)" },
                ].map((topic) => (
                  <label key={topic.id} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={msnTopics.includes(topic.id)}
                      onChange={() => toggleTopic(topic.id)}
                      className="rounded"
                    />
                    <span>{topic.label}</span>
                  </label>
                ))}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Estado Push: {msnSettings.subscribed ? "Suscrito" : "Inactivo"} · Permiso navegador:{" "}
                {msnSettings.pushPermission} · {msnMessages.filter((m) => !m.read).length} mensajes sin leer
              </p>
            </form>

            {/* AI Support Desk (soportedigital@msndigital.com) */}
            <form onSubmit={(e) => void handleAskSupportAi(e)} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={supportPrompt}
                onChange={(e) => setSupportPrompt(e.target.value)}
                placeholder="Escribir consulta a soportedigital@msndigital.com..."
                className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={supportLoading || !supportPrompt.trim()}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {supportLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Enviar a Soporte IA
              </button>
            </form>

            {supportError && <p className="text-xs text-rose-600 dark:text-rose-400">{supportError}</p>}

            {/* Live msncorreodigital Notifications Inbox */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
              {msnMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => onMarkMessageRead(msg.id)}
                  className="w-full p-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-sky-300/90">
                    <span className="font-mono truncate">{msg.sender}</span>
                    <span>{msg.read ? "Leído" : "Nuevo"}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{msg.subject}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {msg.body}
                  </p>
                </button>
              ))}
            </div>
          </section>
          )}
        </div>
      </div>
    </div>
  );
}
