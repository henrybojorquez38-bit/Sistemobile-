import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
} from "lucide-react";
import {
  AutofillAddress,
  AutofillCard,
  BrowserTab,
  SavedPassword,
  TabGroup,
} from "../types";

interface SecuritySyncViewProps {
  enhancedProtection: boolean;
  onToggleEnhancedProtection: (next: boolean) => void;
  passwords: SavedPassword[];
  onAddPassword: (entry: Omit<SavedPassword, "id" | "updatedAt">) => void;
  onDeletePassword: (id: string) => void;
  addresses: AutofillAddress[];
  cards: AutofillCard[];
  onAddAddress: (addr: Omit<AutofillAddress, "id">) => void;
  tabs: BrowserTab[];
  groups: TabGroup[];
  onOpenTabsDrawer: () => void;
}

function generateStrongPassword(length = 16): string {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?";
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (n) => charset[n % charset.length]).join("");
}

function isWeakPassword(pw: string): boolean {
  if (pw.length < 10) return true;
  if (/^(123456|password|qwerty|admin|abc123)$/i.test(pw)) return true;
  const hasNum = /\d/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  return !(hasNum && hasUpper);
}

export function SecuritySyncView({
  enhancedProtection,
  onToggleEnhancedProtection,
  passwords,
  onAddPassword,
  onDeletePassword,
  addresses,
  cards,
  onAddAddress,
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

  // Password manager state
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newSite, setNewSite] = useState("");
  const [newUser, setNewUser] = useState("");
  const [newPass, setNewPass] = useState("");

  // Autofill demo form state
  const [demoName, setDemoName] = useState("");
  const [demoStreet, setDemoStreet] = useState("");
  const [demoCity, setDemoCity] = useState("");
  const [demoCard, setDemoCard] = useState("");
  const [newAddrLabel, setNewAddrLabel] = useState("");
  const [newAddrStreet, setNewAddrStreet] = useState("");
  const [newAddrCity, setNewAddrCity] = useState("");

  // Security checkup summary
  const [checkupRanAt, setCheckupRanAt] = useState<string>("Hoy, 06:08");

  const weakPasswords = useMemo(() => {
    const counts = new Map<string, number>();
    passwords.forEach((p) => counts.set(p.password, (counts.get(p.password) || 0) + 1));
    return passwords.filter((p) => isWeakPassword(p.password) || (counts.get(p.password) || 0) > 1);
  }, [passwords]);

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

  const handleCopyPassword = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleAutofillDemo = () => {
    const addr = addresses[0];
    const card = cards[0];
    if (addr) {
      setDemoName(addr.fullName);
      setDemoStreet(addr.street);
      setDemoCity(addr.cityPostal);
    }
    if (card) {
      setDemoCard(`${card.brand} •••• ${card.last4} (${card.expiry})`);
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
                {weakPasswords.length > 0 ? (
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {weakPasswords.length > 0
                      ? `${weakPasswords.length} contraseña(s) en riesgo detectadas`
                      : "Todas tus contraseñas son seguras"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {weakPasswords.length > 0
                      ? "Reemplaza claves cortas o simples en el Administrador abajo"
                      : "Sin claves repetidas ni comprometidas"}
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
                    Cifrado en la nube activo para tus datos sincronizados
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Google Password Manager */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Administrador de contraseñas de Google
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {passwords.length} credenciales guardadas con cifrado local · Generador criptográfico integrado
            </p>
          </div>
        </div>

        {/* Add / Generate Password Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSite.trim() || !newUser.trim() || !newPass.trim()) return;
            onAddPassword({ site: newSite.trim(), username: newUser.trim(), password: newPass.trim() });
            setNewSite("");
            setNewUser("");
            setNewPass("");
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
        >
          <input
            type="text"
            value={newSite}
            onChange={(e) => setNewSite(e.target.value)}
            placeholder="Sitio web (ej. tienda.es)"
            className="md:col-span-3 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={newUser}
            onChange={(e) => setNewUser(e.target.value)}
            placeholder="Usuario o correo"
            className="md:col-span-3 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
          <div className="md:col-span-4 flex gap-1.5">
            <input
              type="text"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Contraseña"
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setNewPass(generateStrongPassword(16))}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              Generar segura
            </button>
          </div>
          <button
            type="submit"
            className="md:col-span-2 min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Guardar
          </button>
        </form>

        {/* Password List */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {passwords.map((item) => {
            const weak = isWeakPassword(item.password);
            const revealed = Boolean(revealedIds[item.id]);
            return (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.site}</p>
                    {weak && (
                      <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                        · Contraseña débil
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.username} · {item.updatedAt}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-lg">
                    {revealed ? item.password : "••••••••••••"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRevealedIds((p) => ({ ...p, [item.id]: !p[item.id] }))}
                    aria-label={revealed ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyPassword(item.id, item.password)}
                    aria-label="Copiar contraseña"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePassword(item.id)}
                    aria-label="Eliminar credencial"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Row: Synced Devices & Tab Groups + Autofill */}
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
                  <p className="text-xs text-slate-500 dark:text-slate-400">Favoritos, pestañas y contraseñas</p>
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

        {/* Autofill Addresses & Cards + Interactive Demo */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Autocompletar pagos y direcciones
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {addresses.length} dirección(es) · {cards.length} método(s) guardado(s)
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutofillDemo}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Probar Autocompletar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <MapPin className="w-4 h-4 text-blue-600" />
                Direcciones guardadas
              </div>
              {addresses.map((a) => (
                <div key={a.id} className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {a.label} · {a.fullName}
                  </p>
                  <p>{a.street}</p>
                  <p>{a.cityPostal}</p>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newAddrLabel.trim() || !newAddrStreet.trim()) return;
                  onAddAddress({
                    label: newAddrLabel.trim(),
                    fullName: addresses[0]?.fullName || "Usuario Sistemobile",
                    street: newAddrStreet.trim(),
                    cityPostal: newAddrCity.trim() || "Ciudad",
                    phone: "+52 55 0000 0000",
                  });
                  setNewAddrLabel("");
                  setNewAddrStreet("");
                  setNewAddrCity("");
                }}
                className="pt-2 space-y-1.5 border-t border-slate-200 dark:border-slate-800"
              >
                <input
                  type="text"
                  value={newAddrLabel}
                  onChange={(e) => setNewAddrLabel(e.target.value)}
                  placeholder="Etiqueta (ej. Oficina)"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <input
                  type="text"
                  value={newAddrStreet}
                  onChange={(e) => setNewAddrStreet(e.target.value)}
                  placeholder="Calle y número"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="submit"
                  className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-white dark:hover:bg-slate-800"
                >
                  Añadir dirección
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <CreditCard className="w-4 h-4 text-blue-600" />
                Vista previa de formulario web
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={demoName}
                  onChange={(e) => setDemoName(e.target.value)}
                  placeholder="Nombre completo"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <input
                  type="text"
                  value={demoStreet}
                  onChange={(e) => setDemoStreet(e.target.value)}
                  placeholder="Dirección de envío"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <input
                  type="text"
                  value={demoCity}
                  onChange={(e) => setDemoCity(e.target.value)}
                  placeholder="Ciudad y código postal"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <input
                  type="text"
                  value={demoCard}
                  onChange={(e) => setDemoCard(e.target.value)}
                  placeholder="Método de pago guardado"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
