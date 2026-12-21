import { useEffect, useState } from "react";
import { User } from "firebase/auth";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Info,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { StudioMinomusProvider, StudioMinomusSession } from "../types";

export const STUDIO_SUBSCRIPTION_URL = "https://mpago.la/1osPhQM";
export const SKANER_ACCOUNT_URL = "https://skaner-inc-com.cloud.run/";
export const WWSMOBILE_CHAT_URL = "https://wwsmobile.ai.studio";

const COUNTRY_AREA_CODES: Array<{ code: string; label: string }> = [
  { code: "+52", label: "+52 México" },
  { code: "+1", label: "+1 EE. UU. / Canadá" },
  { code: "+34", label: "+34 España" },
  { code: "+54", label: "+54 Argentina" },
  { code: "+57", label: "+57 Colombia" },
  { code: "+56", label: "+56 Chile" },
  { code: "+51", label: "+51 Perú" },
  { code: "+55", label: "+55 Brasil" },
  { code: "+593", label: "+593 Ecuador" },
  { code: "+58", label: "+58 Venezuela" },
  { code: "+502", label: "+502 Guatemala" },
  { code: "+503", label: "+503 El Salvador" },
  { code: "+504", label: "+504 Honduras" },
  { code: "+505", label: "+505 Nicaragua" },
  { code: "+506", label: "+506 Costa Rica" },
  { code: "+507", label: "+507 Panamá" },
  { code: "+591", label: "+591 Bolivia" },
  { code: "+595", label: "+595 Paraguay" },
  { code: "+598", label: "+598 Uruguay" },
  { code: "+1-809", label: "+1-809 Rep. Dominicana" },
  { code: "+44", label: "+44 Reino Unido" },
];

export interface StudioMinomusLoginPayload {
  provider: StudioMinomusProvider;
  accountLabel: string;
  mpReference: string;
}

export interface StudioMinomusConfirmPayload {
  provider: StudioMinomusProvider;
  accountLabel: string;
  mpReference?: string;
  newPassword: string;
  confirmPassword: string;
  countryCode: string;
  phoneNumber: string;
}

interface StudioMinomusAccessModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authLoading: boolean;
  onSignInGoogle: () => void;
  session: StudioMinomusSession | null;
  onLogin: (payload: StudioMinomusLoginPayload) => Promise<void>;
  onLogout: () => Promise<void>;
  onOpenAjustes: () => void;
}

export function StudioMinomusAccessModal({
  open,
  onClose,
  user,
  authLoading,
  onSignInGoogle,
  session,
  onLogin,
  onLogout,
  onOpenAjustes,
}: StudioMinomusAccessModalProps) {
  const [provider, setProvider] = useState<StudioMinomusProvider>(session?.provider || "skaner");
  const [skanerAccountInput, setSkanerAccountInput] = useState("");
  const [sistemobileAccountInput, setSistemobileAccountInput] = useState("Cuenta Sistemobile");
  const [mpReference, setMpReference] = useState("");
  const [showRef, setShowRef] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const resolvedLabel =
    provider === "google"
      ? user?.email || user?.displayName || "Cuenta de Google"
      : provider === "skaner"
        ? skanerAccountInput.trim() || "Cuenta Skaner (skaner-inc-com.cloud.run)"
        : sistemobileAccountInput.trim() || "Cuenta Sistemobile";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!mpReference.trim()) {
      setError("Ingresa la clave o número de referencia que te dio Mercado Pago (ejemplo: INC n.101010).");
      return;
    }
    setLoading(true);
    try {
      await onLogin({
        provider,
        accountLabel: resolvedLabel,
        mpReference: mpReference.trim(),
      });
      setMpReference("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión en Studio Minomus ★.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-minomus-modal-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-sky-400/40 bg-slate-950 text-slate-100 shadow-2xl p-5 md:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono text-sky-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              <span>Detalles de información y número de acceso</span>
            </p>
            <h2 id="studio-minomus-modal-title" className="text-lg md:text-xl font-bold text-white">
              Studio Minomus ★ · Suscripción y Acceso
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Estudio creativo y espacio neuronal Minomus con sincronización activa en Sistemobile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalles de Studio Minomus"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Subscription CTA Box */}
        <div className="rounded-2xl border border-sky-500/35 bg-sky-950/35 p-4 space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4" />
              <span>Suscripción en Mercado Pago y redirección al Studio</span>
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Al entrar a pagar tu suscripción en Mercado Pago, recibirás una redirección directa al sitio y tu clave o{" "}
              <strong className="text-white">número de referencia de Mercado Pago</strong> (ejemplo:{" "}
              <span className="font-mono text-sky-300">INC n.101010</span>) para iniciar sesión aquí.
            </p>
          </div>
          <a
            href={STUDIO_SUBSCRIPTION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-[0_0_16px_rgba(37,99,235,0.45)]"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Suscripción al Studio (Mercado Pago)</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>

        {/* Active Session Banner */}
        {session ? (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Sesión iniciada · Sincronizada con Sistemobile</span>
                </p>
                <p className="text-xs text-slate-200">
                  Cuenta: <strong>{session.accountLabel}</strong> · Referencia:{" "}
                  <span className="font-mono text-sky-300">{session.maskedReference}</span>
                </p>
                <p className="text-[11px] text-slate-300">
                  {session.confirmedInSettings
                    ? `Contraseña confirmada en Ajustes · Chat WWsmobile (${session.maskedPhone || ""}) vinculado.`
                    : "Siguiente paso: entra a Ajustes para confirmar tu contraseña de Studio Minomus y tu teléfono para enviar la bienvenida a WWsmobile."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onLogout()}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-700 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 flex items-center gap-1 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAjustes();
                }}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Settings className="w-4 h-4" />
                <span>
                  {session.confirmedInSettings ? "Ver confirmación en Ajustes" : "Confirmar contraseña y teléfono en Ajustes"}
                </span>
              </button>
              {session.confirmedInSettings && (
                <a
                  href={WWSMOBILE_CHAT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-xl border border-emerald-400/50 bg-emerald-600/20 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-600/30"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Abrir WWsmobile</span>
                </a>
              )}
            </div>
          </div>
        ) : (
          /* Account Selection + Mercado Pago Reference Password Login Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-white">1. Elige tu cuenta de acceso</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setProvider("skaner")}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                    provider === "skaner"
                      ? "border-sky-400 bg-sky-500/20 text-white"
                      : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span className="block font-bold">Cuenta de Skaner</span>
                  <span className="block text-[10px] text-sky-300 truncate">skaner-inc-com.cloud.run</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider("sistemobile")}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                    provider === "sistemobile"
                      ? "border-sky-400 bg-sky-500/20 text-white"
                      : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span className="block font-bold">Cuenta Sistemobile</span>
                  <span className="block text-[10px] text-slate-400">Sincronizada</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider("google")}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                    provider === "google"
                      ? "border-sky-400 bg-sky-500/20 text-white"
                      : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span className="block font-bold">Cuenta de Google</span>
                  <span className="block text-[10px] text-slate-400 truncate">
                    {user?.email || "Iniciar con Google"}
                  </span>
                </button>
              </div>
            </div>

            {provider === "skaner" && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-sky-300 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Cuenta de Skaner oficial</span>
                  </span>
                  <a
                    href={SKANER_ACCOUNT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>{SKANER_ACCOUNT_URL}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="text"
                  value={skanerAccountInput}
                  onChange={(e) => setSkanerAccountInput(e.target.value)}
                  placeholder="Usuario o correo de tu cuenta Skaner (opcional)"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            {provider === "sistemobile" && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2">
                <label className="block text-[11px] font-semibold text-sky-300">
                  Identificador de tu cuenta Sistemobile
                </label>
                <input
                  type="text"
                  value={sistemobileAccountInput}
                  onChange={(e) => setSistemobileAccountInput(e.target.value)}
                  placeholder="Usuario o correo en Sistemobile"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            {provider === "google" && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 flex flex-wrap items-center justify-between gap-2">
                {user ? (
                  <div className="text-xs text-slate-200">
                    <p className="font-bold text-white">{user.displayName || "Usuario Google"}</p>
                    <p className="text-[11px] text-emerald-400">{user.email}</p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-300">Conecta tu cuenta de Google para sincronizar tu acceso.</p>
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={onSignInGoogle}
                      className="min-h-[38px] px-3.5 rounded-xl bg-white text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-200 disabled:opacity-60"
                    >
                      {authLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
                      <span>Conectar Google</span>
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="mp-reference-password" className="block text-xs font-bold text-white">
                2. Barra de contraseña · Clave o número de referencia de Mercado Pago
              </label>
              <p className="text-[11px] text-slate-400">
                Coloca la clave de referencia que te dio Mercado Pago al suscribirte (ejemplo:{" "}
                <span className="font-mono text-sky-300">INC n.101010</span>).
              </p>
              <div className="relative flex items-center">
                <KeyRound className="w-4 h-4 text-sky-400 absolute left-3 pointer-events-none" />
                <input
                  id="mp-reference-password"
                  type={showRef ? "text" : "password"}
                  value={mpReference}
                  onChange={(e) => setMpReference(e.target.value)}
                  placeholder="Ejemplo: INC n.101010"
                  autoComplete="current-password"
                  className="w-full min-h-[44px] pl-9 pr-10 rounded-xl border border-slate-700 bg-slate-900 text-xs md:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => setShowRef((prev) => !prev)}
                  aria-label={showRef ? "Ocultar clave" : "Mostrar clave"}
                  className="absolute right-2 min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white"
                >
                  {showRef ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-950/50 border border-rose-500/40 rounded-xl p-2.5">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={loading || !mpReference.trim()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs md:text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                <span>Iniciar sesión</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAjustes();
                }}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-700 text-xs font-semibold text-sky-300 hover:bg-slate-900 flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Ir a Ajustes</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface StudioMinomusSettingsCardProps {
  user: User | null;
  authLoading: boolean;
  onSignInGoogle: () => void;
  session: StudioMinomusSession | null;
  onConfirmSettings: (payload: StudioMinomusConfirmPayload) => Promise<void>;
  defaultExpanded?: boolean;
}

export function StudioMinomusSettingsCard({
  user,
  authLoading,
  onSignInGoogle,
  session,
  onConfirmSettings,
  defaultExpanded = false,
}: StudioMinomusSettingsCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || Boolean(session));
  const [provider, setProvider] = useState<StudioMinomusProvider>(session?.provider || "skaner");
  const [accountLabelInput, setAccountLabelInput] = useState(session?.accountLabel || "");
  const [mpReference, setMpReference] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [countryCode, setCountryCode] = useState(session?.countryCode || "+52");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedWelcome, setCopiedWelcome] = useState(false);

  useEffect(() => {
    if (defaultExpanded) setExpanded(true);
  }, [defaultExpanded]);

  useEffect(() => {
    if (session) {
      setProvider(session.provider);
      setAccountLabelInput(session.accountLabel);
      if (session.countryCode) setCountryCode(session.countryCode);
    }
  }, [session]);

  const resolvedAccountLabel =
    provider === "google"
      ? user?.email || user?.displayName || "Cuenta de Google"
      : accountLabelInput.trim() ||
        (provider === "skaner" ? "Cuenta Skaner (skaner-inc-com.cloud.run)" : "Cuenta Sistemobile");

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!session && !mpReference.trim()) {
      setError("Ingresa la clave o número de referencia que te dio Mercado Pago (ejemplo: INC n.101010).");
      return;
    }
    if (newPassword.length < 6) {
      setError("La contraseña para Studio Minomus debe tener al menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden. Verifica ambos campos.");
      return;
    }
    const cleanDigits = phoneNumber.replace(/\D/g, "");
    if (cleanDigits.length < 6) {
      setError("Ingresa un número telefónico válido junto con el código de área de país.");
      return;
    }

    setSaving(true);
    try {
      await onConfirmSettings({
        provider,
        accountLabel: resolvedAccountLabel,
        mpReference: mpReference.trim() || undefined,
        newPassword,
        confirmPassword,
        countryCode,
        phoneNumber: cleanDigits,
      });
      setNewPassword("");
      setConfirmPassword("");
      setMpReference("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la confirmación en Ajustes.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyWelcome = async () => {
    if (!session?.welcomeMessage) return;
    try {
      await navigator.clipboard.writeText(session.welcomeMessage);
      setCopiedWelcome(true);
      window.setTimeout(() => setCopiedWelcome(false), 2200);
    } catch {
      setCopiedWelcome(false);
    }
  };

  return (
    <div className="rounded-2xl border border-sky-500/45 bg-slate-50 dark:bg-slate-900/95 overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-sky-500/10 transition-colors"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Lock className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="min-w-0">
            <span className="block font-bold text-slate-900 dark:text-white truncate">
              Cuenta Studio Minomus ★ y Bienvenida WWsmobile
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {session?.confirmedInSettings
                ? `Confirmada · ${session.maskedPhone || ""} · WhatsApp Sistemobile`
                : "Confirma tu contraseña, teléfono con área de país y bienvenida"}
            </span>
          </span>
        </span>
        <span className="text-[11px] font-bold text-blue-600 dark:text-sky-400 shrink-0">
          {expanded ? "Ocultar" : "Abrir"}
        </span>
      </button>

      {expanded && (
        <div className="p-3.5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Confirma aquí la contraseña que usarás para acceder a tu cuenta de <strong>Studio Minomus ★</strong> e
            ingresa tu número telefónico con código de área de país para enviar la bienvenida a{" "}
            <a
              href={WWSMOBILE_CHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 dark:text-sky-400 underline"
            >
              https://wwsmobile.ai.studio
            </a>{" "}
            (tu chat de conversación <strong>WhatsApp Sistemobile</strong>).
          </p>

          <form onSubmit={handleConfirm} className="space-y-2.5">
            {!session && (
              <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Cuenta vinculada (Skaner / Sistemobile / Google)
                  </span>
                  <a
                    href={STUDIO_SUBSCRIPTION_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                  >
                    Suscripción al Studio →
                  </a>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["skaner", "sistemobile", "google"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setProvider(p)}
                      className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-bold capitalize ${
                        provider === p
                          ? "border-blue-600 dark:border-sky-400 bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950"
                          : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {provider === "google" && !user && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={onSignInGoogle}
                    className="w-full min-h-[36px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-semibold text-slate-800 dark:text-white flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Conectar Cuenta de Google</span>
                  </button>
                )}
                {provider !== "google" && (
                  <input
                    type="text"
                    value={accountLabelInput}
                    onChange={(e) => setAccountLabelInput(e.target.value)}
                    placeholder={
                      provider === "skaner"
                        ? "Cuenta Skaner (skaner-inc-com.cloud.run)"
                        : "Cuenta Sistemobile"
                    }
                    className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                )}
                <input
                  type="password"
                  value={mpReference}
                  onChange={(e) => setMpReference(e.target.value)}
                  placeholder="Clave de referencia Mercado Pago (ej. INC n.101010)"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
            )}

            {session && (
              <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-800 dark:text-sky-200 truncate">
                  {session.accountLabel} · Ref. {session.maskedReference}
                </span>
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
            )}

            {/* Confirm Password for Studio Minomus */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-800 dark:text-slate-200">
                  Confirmar contraseña de Studio Minomus
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasswords((p) => !p)}
                  className="text-[11px] font-semibold text-blue-600 dark:text-sky-400 flex items-center gap-1"
                >
                  {showPasswords ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showPasswords ? "Ocultar" : "Ver"}</span>
                </button>
              </div>
              <input
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Contraseña de acceso para Studio Minomus"
                autoComplete="new-password"
                className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirma nuevamente tu contraseña"
                autoComplete="new-password"
                className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            {/* Phone number with country code for WhatsApp Sistemobile (wwsmobile.ai.studio) */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>Teléfono con área de país (para bienvenida en WhatsApp Sistemobile)</span>
              </label>
              <div className="grid grid-cols-12 gap-2">
                <select
                  aria-label="Código de área de país"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="col-span-5 min-h-[38px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {COUNTRY_AREA_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Número telefónico"
                  aria-label="Número telefónico"
                  className="col-span-7 min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {error && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Confirmar contraseña y enviar bienvenida a WWsmobile</span>
            </button>
          </form>

          {session?.confirmedInSettings && session.welcomeMessage && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2">
              <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Bienvenida lista para WhatsApp Sistemobile ({session.welcomePreparedAt})
              </p>
              <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                {session.welcomeMessage}
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={WWSMOBILE_CHAT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Abrir chat wwsmobile.ai.studio</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyWelcome()}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedWelcome ? "Copiado" : "Copiar"}</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
            <a
              href={SKANER_ACCOUNT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1"
            >
              <span>Cuenta Skaner</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={STUDIO_SUBSCRIPTION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1"
            >
              <span>Suscripción al Studio</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
