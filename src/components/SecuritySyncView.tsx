import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Laptop,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";
import { BrowserTab, TabGroup } from "../types";

interface SecuritySyncViewProps {
  enhancedProtection: boolean;
  onToggleEnhancedProtection: (next: boolean) => void;
  tabs: BrowserTab[];
  groups: TabGroup[];
  onOpenTabsDrawer: () => void;
}

export function SecuritySyncView({
  enhancedProtection,
  onToggleEnhancedProtection,
  tabs,
  groups,
  onOpenTabsDrawer,
}: SecuritySyncViewProps) {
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

  // Security checkup summary
  const [checkupRanAt, setCheckupRanAt] = useState<string>("Hoy, 06:08");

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

  return (
    <div className="space-y-6">
      {/* Top Row: Enhanced Protection & Proactive Security Checkup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Navegación segura de primer nivel · Cifrado de extremo a extremo
              </p>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Modo de Protección Mejorada
              </h1>
            </div>

            <button
              type="button"
              onClick={() => onToggleEnhancedProtection(!enhancedProtection)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                enhancedProtection
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {enhancedProtection ? "Activada (Nivel Máximo)" : "Activar Protección Mejorada"}
            </button>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Analiza sitios web en tiempo real antes de abrirlos, bloquea descargas peligrosas y protege tu cuenta frente a suplantación de identidad.
          </p>

          <form onSubmit={handleScanUrl} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Verifica una URL sospechosa (ej. https://sitio-ejemplo.com)"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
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

        {/* Proactive Security Checkup */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Verificación de seguridad
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Última revisión: {checkupRanAt}
                </p>
              </div>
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
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div className="py-3 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Sistemobile actualizado
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Parches de navegación y motor web al día
                  </p>
                </div>
              </div>

              <div className="py-3 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Sin contraseñas almacenadas en la app
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Las credenciales se gestionan fuera de Sistemobile, en tu bóveda segura.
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
                    {enhancedProtection ? "Navegación Segura Mejorada activa" : "Navegación en modo estándar"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Protección activa para enlaces y navegación sincronizada
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Honest external note replacing any local password manager */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed max-w-3xl">
          Tus contraseñas no se muestran ni se guardan en Sistemobile. Gestiónalas únicamente en el Administrador de contraseñas oficial de Google o en tu bóveda segura.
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
      </section>

      {/* Bottom Row: Synced Devices & Tab Groups + Empty DEMO Autofill Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Synced Devices & Tab Groups */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Sincronización y Dispositivos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {tabs.length} pestañas · {groups.length} grupos en la nube
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenTabsDrawer}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Ver grupos
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-blue-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Pixel 9 · Este teléfono</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Favoritos y pestañas sincronizadas</p>
                </div>
              </div>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Sincronizado</span>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Laptop className="w-4 h-4 text-slate-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Chromebook Plus</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">1 pestaña abierta · Lectura</p>
                </div>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Activo hace 12 min</span>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Tablet className="w-4 h-4 text-slate-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Pixel Tablet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">1 pestaña abierta · Viaje</p>
                </div>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Activo hace 1 h</span>
            </div>
          </div>
        </section>

        {/* Empty Autofill Zones labeled clearly as Demo — sin datos */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Autocompletado de direcciones y pagos
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Demo — sin datos
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <MapPin className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                Direcciones guardadas
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Demo — sin datos
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <CreditCard className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                Métodos de pago
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Demo — sin datos
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
