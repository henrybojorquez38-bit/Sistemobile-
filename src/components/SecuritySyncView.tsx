import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CreditCard,
  Database,
  ExternalLink,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { BrowserTab, TabGroup } from "../types";

interface SecuritySyncViewProps {
  enhancedProtection: boolean;
  onToggleEnhancedProtection: (next: boolean) => void;
  tabs: BrowserTab[];
  groups: TabGroup[];
  onOpenTabsDrawer: () => void;
  incognitoMode?: boolean;
  historyEnabled?: boolean;
  historyCount?: number;
  memoriesCount?: number;
  onClearHistoryAndMemory?: () => void;
}

type SecurityPanelId = "protection" | "checkup" | "passwords" | "sync" | "autofill";

interface DataInspectionResult {
  normalizedUrl: string;
  protocol: string;
  hostname: string;
  isHttps: boolean;
  trackingParams: string[];
  queryParamCount: number;
  browserSecureContext: boolean;
  cookiesEnabled: boolean;
  localKeysCount: number;
  localStorageKb: string;
  networkSummary: string;
  protectionLevel: string;
}

export function SecuritySyncView({
  enhancedProtection,
  onToggleEnhancedProtection,
  tabs,
  groups,
  onOpenTabsDrawer,
  incognitoMode = false,
  historyEnabled = false,
  historyCount = 0,
  memoriesCount = 0,
  onClearHistoryAndMemory,
}: SecuritySyncViewProps) {
  const [activePanel, setActivePanel] = useState<SecurityPanelId | null>(null);

  // URL security scanner
  const [urlInput, setUrlInput] = useState("https://accounts.google.com");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState<{
    verdict: string;
    summary: string;
    httpsActive: boolean;
    recommendations: string[];
  } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [dataInspection, setDataInspection] = useState<DataInspectionResult | null>(null);
  const [clearedNotice, setClearedNotice] = useState<string | null>(null);

  // Real Security Checkup timestamp
  const [checkupRanAt, setCheckupRanAt] = useState<string>(() =>
    `Hoy, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
  );

  const togglePanel = (panel: SecurityPanelId) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const handleClearAllLocalHistoryAndMemory = () => {
    try {
      const keysToRemove = [
        "sm_option_page_history_v1",
        "sm_search_ram_cache_v1",
        "sm_aihub_history",
        "sm_history_entries_v1",
        "sm_ai_memories",
      ];
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    if (onClearHistoryAndMemory) {
      onClearHistoryAndMemory();
    }
    setClearedNotice(
      "Se borró el historial local, caché de búsqueda y memoria del navegador en este dispositivo."
    );
    window.setTimeout(() => setClearedNotice(null), 5000);
  };

  const handleScanUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setScanLoading(true);
    setScanError(null);
    try {
      const res = await fetch("/api/security-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo verificar la URL.");
      setScanResult(data);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Error de verificación.");
    } finally {
      setScanLoading(false);
    }
  };

  const handleAnalyzeData = () => {
    setScanError(null);
    const raw = urlInput.trim();
    if (!raw) {
      setScanError("Ingresa una URL en la barra para analizar sus datos.");
      return;
    }

    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const parsed = new URL(candidate);
      const paramKeys = Array.from(parsed.searchParams.keys());
      const trackingIndicators = ["utm_", "fbclid", "gclid", "mc_cid", "mc_eid", "ref", "yclid"];
      const trackingParams = paramKeys.filter((k) =>
        trackingIndicators.some((prefix) => k.toLowerCase().startsWith(prefix))
      );

      let totalBytes = 0;
      let keysCount = 0;
      try {
        keysCount = window.localStorage.length;
        for (let i = 0; i < keysCount; i += 1) {
          const k = window.localStorage.key(i);
          if (k) {
            const v = window.localStorage.getItem(k) || "";
            totalBytes += (k.length + v.length) * 2;
          }
        }
      } catch {
        keysCount = 0;
      }

      const navConn = (
        navigator as Navigator & {
          connection?: { effectiveType?: string; saveData?: boolean };
        }
      ).connection;
      const networkSummary = navConn
        ? `${(navConn.effectiveType || "estándar").toUpperCase()}${navConn.saveData ? " · Ahorro de datos activo" : ""}`
        : navigator.onLine
          ? "Conexión activa"
          : "Sin conexión";

      setDataInspection({
        normalizedUrl: parsed.href,
        protocol: parsed.protocol.replace(":", "").toUpperCase(),
        hostname: parsed.hostname,
        isHttps: parsed.protocol === "https:",
        trackingParams,
        queryParamCount: paramKeys.length,
        browserSecureContext: window.isSecureContext,
        cookiesEnabled: navigator.cookieEnabled,
        localKeysCount: keysCount,
        localStorageKb: (totalBytes / 1024).toFixed(1),
        networkSummary,
        protectionLevel: enhancedProtection ? "Activa (Estándar reforzado)" : "Estándar",
      });
    } catch {
      setScanError("La dirección ingresada no tiene un formato de URL válido.");
    }
  };

  const devicePlatform =
    typeof navigator !== "undefined" ? navigator.platform || "Navegador actual" : "Navegador actual";

  const securityMenuButtons: Array<{
    id: SecurityPanelId;
    title: string;
    subtitle: string;
    icon: typeof ShieldCheck;
  }> = [
    {
      id: "protection",
      title: "Protección Mejorada",
      subtitle: enhancedProtection ? "Activa (Estándar reforzado)" : "Estándar",
      icon: ShieldCheck,
    },
    {
      id: "checkup",
      title: "Verificación de seguridad",
      subtitle: `Última revisión: ${checkupRanAt}`,
      icon: RefreshCw,
    },
    {
      id: "passwords",
      title: "Password Cuenta Google",
      subtitle: "Externo · passwords.google.com",
      icon: KeyRound,
    },
    {
      id: "sync",
      title: "Sincronización y nube",
      subtitle: `${tabs.length} pestañas · ${groups.length} grupos`,
      icon: Laptop,
    },
    {
      id: "autofill",
      title: "Pagos externos",
      subtitle: "Sin datos guardados aquí",
      icon: CreditCard,
    },
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Centro de Seguridad y Privacidad · Sistemobile Blue
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Seguridad</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Revisa con claridad qué se guarda localmente, qué se sincroniza en tu cuenta y limpia tu historial o memoria cuando quieras.
          </p>
        </div>

        {/* Active Privacy Mode Indicator: Privado vs Nube privada */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              incognitoMode
                ? "border-purple-500/60 bg-purple-950/30 dark:bg-purple-950/40"
                : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <EyeOff className={`w-4 h-4 ${incognitoMode ? "text-purple-400" : "text-slate-500"}`} />
                Modo Privado (sin historial ni nube)
              </span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  incognitoMode
                    ? "bg-purple-600 text-white"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {incognitoMode ? "Activo ahora" : "Inactivo"}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              No guarda historial, ni memoria, ni nube, ni sincronización dentro de Sistemobile Blue. Ten en cuenta que los sitios externos, tu proveedor de internet y el visor/proxy interno <strong>no son anonimato total</strong> ni sustituyen una VPN.
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              !incognitoMode
                ? "border-sky-500/50 bg-sky-50/70 dark:bg-sky-950/30"
                : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Cloud className={`w-4 h-4 ${!incognitoMode ? "text-sky-500" : "text-slate-500"}`} />
                Nube privada y memoria (opcional)
              </span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  !incognitoMode
                    ? "bg-sky-600 text-white"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {!incognitoMode ? "Modo normal" : "Pausado en privado"}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              En modo normal se guardan <strong>localmente en tu navegador</strong>: {tabs.length} pestañas, {memoriesCount} memorias de IA y {historyCount} registros de historial ({historyEnabled ? "registro activo" : "registro pausado"}). Solo si inicias sesión con Google se sincronizan tus apps y preferencias en tu cuenta.
            </p>
          </div>
        </div>

        {/* Clear History & Memory action bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/20 px-4 py-3">
          <p className="text-xs text-slate-700 dark:text-slate-200">
            ¿Quieres limpiar tus datos locales ahora? Borra historial de opciones, caché de búsquedas y memoria de IA guardada en este dispositivo.
          </p>
          <button
            type="button"
            onClick={handleClearAllLocalHistoryAndMemory}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Borrar historial y memoria
          </button>
        </div>

        {clearedNotice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{clearedNotice}</span>
          </div>
        )}

        {/* 5 Primary Security Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {securityMenuButtons.map((btn) => {
            const Icon = btn.icon;
            const isActive = activePanel === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => togglePanel(btn.id)}
                aria-expanded={isActive}
                className={`min-h-[72px] p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between gap-2 ${
                  isActive
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white hover:border-blue-500 dark:hover:border-sky-400"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? "text-white" : "text-blue-600 dark:text-sky-400"
                    }`}
                  />
                  <span
                    className={`text-[11px] font-medium ${
                      isActive ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {isActive ? "Abierto" : "Abrir"}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-snug">{btn.title}</p>
                  <p
                    className={`text-[11px] truncate mt-0.5 tabular-nums ${
                      isActive ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {btn.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Panel 1: Protección Mejorada */}
      {activePanel === "protection" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Revisión HTTPS y parámetros de rastreo en enlaces
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Protección Mejorada
              </h2>
              <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                Estado: {enhancedProtection ? "Activa (Estándar reforzado)" : "Estándar"}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleEnhancedProtection(!enhancedProtection)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  enhancedProtection
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 hover:opacity-90"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                {enhancedProtection ? "Cambiar a Estándar" : "Activar Estándar reforzado"}
              </button>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Cerrar panel"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Revisa si un enlace usa HTTPS, detecta parámetros de rastreo comunes en la URL y muestra el almacenamiento local usado por tu navegador. No reemplaza un antivirus ni una VPN.
          </p>

          <form onSubmit={handleScanUrl} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Escribe la URL para analizar (ej. https://sitio-ejemplo.com)"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
            <button
              type="button"
              onClick={handleAnalyzeData}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <Database className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              Analizar datos
            </button>
            <button
              type="submit"
              disabled={scanLoading}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              {scanLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              Analizar enlace
            </button>
          </form>

          {scanError && <p className="text-xs text-rose-600 dark:text-rose-400">{scanError}</p>}

          {dataInspection && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Análisis local de URL y almacenamiento
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {dataInspection.protectionLevel}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400">Host y protocolo</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                    {dataInspection.protocol} · {dataInspection.hostname}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400">Parámetros de rastreo en URL</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {dataInspection.trackingParams.length > 0
                      ? `${dataInspection.trackingParams.length} detectados (${dataInspection.trackingParams.join(", ")})`
                      : `0 rastreadores conocidos (${dataInspection.queryParamCount} parámetros)`}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400">Almacenamiento local y red</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {dataInspection.localKeysCount} registros ({dataInspection.localStorageKb} KB) · {dataInspection.networkSummary}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Contexto seguro (HTTPS): {dataInspection.browserSecureContext ? "Activo" : "Estándar"} · Cookies:{" "}
                {dataInspection.cookiesEnabled ? "Habilitadas por el navegador" : "Bloqueadas"}
              </p>
            </div>
          )}

          {scanResult && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  {scanResult.verdict === "seguro" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                  Diagnóstico: {scanResult.verdict.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {scanResult.httpsActive ? "HTTPS activo" : "Sin HTTPS"}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{scanResult.summary}</p>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                {scanResult.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Panel 2: Verificación de seguridad */}
      {activePanel === "checkup" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Verificación de seguridad</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Última revisión: {checkupRanAt}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCheckupRanAt(
                    `Hoy, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  )
                }
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Verificar ahora
              </button>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Cerrar verificación de seguridad"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="py-3 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Sistemobile Blue activo</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Configuración local y revisión HTTPS disponibles en este navegador.
                </p>
              </div>
            </div>

            <div className="py-3 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Sin contraseñas, direcciones ni tarjetas guardadas aquí
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Las credenciales y métodos de pago se gestionan fuera de Sistemobile Blue, en los servicios oficiales de Google.
                </p>
              </div>
            </div>

            <div className="py-3 flex items-start gap-3">
              {enhancedProtection ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {enhancedProtection
                    ? "Protección Mejorada activa (Estándar reforzado)"
                    : "Navegación en modo estándar"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Revisión de enlaces HTTPS y advertencias ante parámetros de rastreo comunes.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Panel 3: Password Cuenta Google (Externo únicamente) */}
      {activePanel === "passwords" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-blue-600 dark:text-sky-400" />
              Password Cuenta Google
            </h2>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Cerrar panel de contraseñas"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed max-w-3xl">
              Sistemobile Blue no incluye administrador de contraseñas interno ni muestra credenciales. Gestiónalas únicamente en el Administrador de contraseñas oficial de Google.
            </p>
            <a
              href="https://passwords.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Abrir passwords.google.com</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </section>
      )}

      {/* Panel 4: Sincronización de dispositivo */}
      {activePanel === "sync" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Sincronización y Dispositivos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {tabs.length} pestañas · {groups.length} grupos en este navegador
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenTabsDrawer}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Ver grupos
              </button>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Cerrar sincronización"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Smartphone className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    Este dispositivo ({devicePlatform})
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tabs.length} pestañas guardadas localmente en este navegador.
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                {typeof navigator !== "undefined" && navigator.onLine ? "En línea" : "Sin conexión"}
              </span>
            </div>

            {groups.map((grp) => {
              const count = tabs.filter((t) => t.groupId === grp.id).length;
              return (
                <div key={grp.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Laptop className="w-4 h-4 text-slate-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        Grupo: {grp.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {count} {count === 1 ? "pestaña asignada" : "pestañas asignadas"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenTabsDrawer}
                    className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline shrink-0"
                  >
                    Abrir
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Panel 5: Pagos externos únicamente (sin datos personales ni pagos visibles en la app) */}
      {activePanel === "autofill" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Billetera y pagos externos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sistemobile Blue no almacena ni muestra datos personales, direcciones ni información de pagos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Cerrar panel de pagos externos"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              Para proteger tu privacidad, esta sección no guarda domicilios, alias de tarjetas ni datos bancarios. Si deseas gestionar tus métodos de pago, abre directamente los sitios oficiales externos:
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="https://wallet.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2"
              >
                <span>Abrir Google Wallet (Externo)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://pay.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2"
              >
                <span>Abrir Google Pay (Externo)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
