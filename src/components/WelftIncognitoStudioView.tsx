import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Globe,
  Lock,
  RefreshCw,
  Search,
  Server,
  Shield,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";

interface WelftIncognitoStudioViewProps {
  onBack: () => void;
  defaultLanguage?: string;
}

const WELFT_HERO_IMAGE = "/assets/aistudio/1000012098_20_p69w_40306d36.jpg";

interface WebExploreData {
  status: number;
  finalUrl: string;
  contentType: string;
  latencyMs: number;
  title: string;
  description: string;
  serverHeader?: string;
  previewText?: string;
  links: Array<{ uri: string; label: string }>;
}

const INCOGNITO_PRESETS = [
  { label: "sxcaner.company", url: "https://sxcaner.company", category: "Core" },
  { label: "arXiv.org Research", url: "https://arxiv.org", category: "Ciencia" },
  { label: "Wikipedia Pública", url: "https://es.wikipedia.org", category: "Enciclopedia" },
  { label: "DuckDuckGo Privado", url: "https://duckduckgo.com", category: "Búsqueda" },
  { label: "GitHub Open Source", url: "https://github.com", category: "Código" },
];

export function WelftIncognitoStudioView({ onBack, defaultLanguage = "Español" }: WelftIncognitoStudioViewProps) {
  const [addressInput, setAddressInput] = useState("https://sxcaner.company");
  const [activeUrl, setActiveUrl] = useState("https://sxcaner.company");
  const [viewMode, setViewMode] = useState<"iframe" | "proxy" | "search">("iframe");
  const [sessionCleared, setSessionCleared] = useState(false);
  const [iframeKey, setIframeKey] = useState(1);

  // Proxy / Safe Reader state
  const [proxyLoading, setProxyLoading] = useState(false);
  const [proxyData, setProxyData] = useState<WebExploreData | null>(null);
  const [proxyError, setProxyError] = useState<string | null>(null);

  // Search state
  const [searchAnswer, setSearchAnswer] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const normalizeUrlOrSearch = (input: string): { isUrl: boolean; target: string } => {
    const trimmed = input.trim();
    if (!trimmed) return { isUrl: true, target: "https://sxcaner.company" };
    if (/^https?:\/\//i.test(trimmed)) {
      return { isUrl: true, target: trimmed };
    }
    if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\/.*)?$/i.test(trimmed) && !trimmed.includes(" ")) {
      return { isUrl: true, target: `https://${trimmed}` };
    }
    return { isUrl: false, target: trimmed };
  };

  const handleNavigate = (inputTarget: string) => {
    setSessionCleared(false);
    const { isUrl, target } = normalizeUrlOrSearch(inputTarget);
    if (isUrl) {
      setActiveUrl(target);
      setAddressInput(target);
      setIframeKey((prev) => prev + 1);
      setViewMode("iframe");
    } else {
      // Execute incognito search
      void executeIncognitoSearch(target);
    }
  };

  const executeIncognitoSearch = async (queryText: string) => {
    setSearchLoading(true);
    setSearchAnswer(null);
    setViewMode("search");
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: queryText,
          goMode: false,
          language: defaultLanguage,
          searchTab: "all",
          region: "Global",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo realizar la búsqueda incógnita.");
      setSearchAnswer(data.answer || "Sin resultados.");
    } catch (err) {
      setSearchAnswer(err instanceof Error ? err.message : "Error de conexión en búsqueda incógnita.");
    } finally {
      setSearchLoading(false);
    }
  };

  const inspectWithProxy = async (targetUrl: string) => {
    setProxyLoading(true);
    setProxyError(null);
    setViewMode("proxy");
    try {
      const res = await fetch("/api/web-explore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo consultar el servidor web.");
      setProxyData(data as WebExploreData);
    } catch (err) {
      setProxyError(err instanceof Error ? err.message : "Error al conectar mediante el proxy seguro.");
    } finally {
      setProxyLoading(false);
    }
  };

  const handleClearSession = () => {
    setAddressInput("");
    setActiveUrl("about:blank");
    setProxyData(null);
    setProxyError(null);
    setSearchAnswer(null);
    setSessionCleared(true);
    setIframeKey((prev) => prev + 1);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Header bar with Return button */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-500/30 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 text-xs md:text-sm font-bold shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:brightness-110 transition-all flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a la página principal</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-mono font-semibold">
            <EyeOff className="w-3.5 h-3.5" />
            <span>Modo Incógnito WELFT</span>
          </span>
          <button
            type="button"
            onClick={handleClearSession}
            title="Limpiar datos de sesión incógnita"
            className="min-h-[40px] px-3 rounded-xl border border-rose-500/40 bg-rose-950/40 text-rose-300 text-xs font-semibold hover:bg-rose-900/60 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpiar sesión</span>
          </button>
        </div>
      </div>

      {/* Hero Card with user's attached image as header */}
      <section className="relative rounded-3xl overflow-hidden border border-emerald-400/50 bg-[#06120e] shadow-[0_0_45px_rgba(16,185,129,0.25)]">
        <div className="relative h-64 sm:h-72 md:h-80 w-full overflow-hidden">
          <img
            src={WELFT_HERO_IMAGE}
            alt="SkanerAI Incógnito WELFT Browser Studio"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06120e] via-[#06120e]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06120e]/80 via-transparent to-[#06120e]/80" />

          <div className="absolute bottom-4 left-4 right-4 md:left-6 md:right-6 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-mono font-black uppercase tracking-wider">
                WELFT Terminal
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-emerald-400/40 text-emerald-300 text-[10px] font-mono">
                Privado local · Sin anonimato total
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white drop-shadow-[0_0_20px_rgba(16,185,129,0.7)]">
              SkanerAI Incógnito WELFT Browser Studio
            </h1>
            <p className="text-xs md:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
              Visor interno en modo privado: no guarda historial local en esta sesión. Aviso honesto: el marco interno y el visor proxy <strong>no garantizan anonimato total</strong> ni sustituyen una VPN frente a sitios externos o tu proveedor de internet.
            </p>
          </div>
        </div>

        {/* Feature Items */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-[#030a08] border-t border-emerald-500/20 text-[11px] text-emerald-200/80">
          <div className="flex items-center gap-2 px-2 py-1">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Sin historial local</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>No reemplaza VPN</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1">
            <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Marco sandbox web</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Proxy de lectura</span>
          </div>
        </div>
      </section>

      {/* Omnibox / Browser Navigation Bar */}
      <section className="rounded-3xl border border-emerald-500/40 bg-[#091510]/95 p-4 md:p-5 space-y-4 shadow-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleNavigate(addressInput);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="flex-1 flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border border-emerald-400/50 bg-[#040a08] shadow-inner focus-within:border-emerald-300">
            <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Escribe una dirección URL (https://...) o consulta para buscar en incógnito..."
              className="flex-1 min-w-0 bg-transparent text-xs md:text-sm text-emerald-50 placeholder:text-emerald-300/40 focus:outline-none min-h-[38px] font-mono"
            />
            {addressInput && (
              <button
                type="button"
                onClick={() => setAddressInput("")}
                className="text-emerald-300/60 hover:text-emerald-200 text-xs p-1"
                title="Limpiar campo"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-bold text-xs md:text-sm hover:brightness-110 transition-all flex items-center gap-1.5 shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Navegar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const { target } = normalizeUrlOrSearch(addressInput || activeUrl);
                void inspectWithProxy(target);
              }}
              className="min-h-[44px] px-3.5 rounded-2xl border border-emerald-400/40 bg-[#0d221a] text-emerald-200 hover:bg-emerald-500/20 text-xs font-semibold flex items-center gap-1.5 shrink-0"
              title="Leer servidor con proxy web seguro"
            >
              <Server className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Visor Proxy</span>
            </button>
          </div>
        </form>

        {/* View Mode Switcher & Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-500/20 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-emerald-300/80 mr-1">Modo:</span>
            <button
              type="button"
              onClick={() => setViewMode("iframe")}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                viewMode === "iframe"
                  ? "bg-emerald-400 text-slate-950"
                  : "border border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/15"
              }`}
            >
              Marco Interno
            </button>
            <button
              type="button"
              onClick={() => {
                if (!proxyData && activeUrl) void inspectWithProxy(activeUrl);
                else setViewMode("proxy");
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                viewMode === "proxy"
                  ? "bg-emerald-400 text-slate-950"
                  : "border border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/15"
              }`}
            >
              Visor Proxy
            </button>
            {searchAnswer && (
              <button
                type="button"
                onClick={() => setViewMode("search")}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                  viewMode === "search"
                    ? "bg-emerald-400 text-slate-950"
                    : "border border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/15"
                }`}
              >
                Búsqueda
              </button>
            )}
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-emerald-400/70 mr-1">Acceso incógnito:</span>
            {INCOGNITO_PRESETS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => handleNavigate(p.url)}
                className="px-2.5 py-1 rounded-lg border border-emerald-500/25 bg-[#07130e] text-[11px] text-emerald-300 hover:border-emerald-400 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Notification banner when session was reset */}
      {sessionCleared && (
        <div className="rounded-2xl border border-emerald-400/40 bg-emerald-950/40 p-4 text-xs text-emerald-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Sesión incógnita reseteada exitosamente. Se vaciaron los parámetros temporales de navegación.</span>
          </div>
          <button
            type="button"
            onClick={() => handleNavigate("https://sxcaner.company")}
            className="text-xs font-bold text-emerald-300 hover:underline"
          >
            Abrir sxcaner.company
          </button>
        </div>
      )}

      {/* Active Browser Viewport: IFrame / Safe Proxy / Search */}
      <section className="rounded-3xl border border-emerald-500/35 bg-[#06120e] overflow-hidden shadow-2xl space-y-0">
        {/* Viewport Control Bar */}
        <div className="px-4 py-2.5 bg-[#040a08] border-b border-emerald-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-[11px] text-emerald-300 truncate max-w-[280px] sm:max-w-md">
              {activeUrl}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIframeKey((prev) => prev + 1)}
              title="Recargar marco interno"
              className="min-h-[32px] px-2.5 rounded-lg border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/15 flex items-center gap-1 text-[11px]"
            >
              <RefreshCw className="w-3 h-3" />
              <span className="hidden sm:inline">Recargar</span>
            </button>
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[32px] px-2.5 rounded-lg bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 text-[11px] hover:bg-emerald-300 transition-colors"
            >
              <span>Abrir en pestaña</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* View mode 1: Internal IFrame */}
        {viewMode === "iframe" && (
          <div className="relative">
            <div className="bg-[#0b1b14] px-4 py-2 border-b border-emerald-500/15 text-[11px] text-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                Marco interno activo con sandbox restrictivo. Si el sitio restringe iframes (X-Frame-Options), usa el
                Visor Proxy.
              </span>
              <button
                type="button"
                onClick={() => void inspectWithProxy(activeUrl)}
                className="font-semibold text-emerald-300 hover:underline flex items-center gap-1"
              >
                <span>Cambiar a Visor Proxy</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            <iframe
              key={iframeKey}
              src={activeUrl}
              title="SkanerAI Incógnito WELFT Browser Studio"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              loading="lazy"
              className="w-full h-[580px] md:h-[680px] bg-white border-0"
            />
          </div>
        )}

        {/* View mode 2: Safe Web Explorer Proxy */}
        {viewMode === "proxy" && (
          <div className="p-4 md:p-6 space-y-4 min-h-[480px]">
            {proxyLoading && (
              <div className="flex flex-col items-center justify-center py-16 space-y-3 text-emerald-300">
                <RefreshCw className="w-8 h-8 animate-spin" />
                <p className="text-xs font-mono">Consultando servidor web seguro y procesando contenido...</p>
              </div>
            )}

            {proxyError && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-950/50 p-4 text-xs text-rose-200 space-y-2">
                <p className="font-bold">Aviso del servidor proxy:</p>
                <p>{proxyError}</p>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode("iframe")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-bold text-xs"
                  >
                    Intentar en marco interno
                  </button>
                </div>
              </div>
            )}

            {proxyData && !proxyLoading && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-500/30 bg-[#030906] p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 pb-2">
                    <div>
                      <p className="text-[11px] font-mono text-emerald-400">
                        HTTP {proxyData.status} · {proxyData.latencyMs} ms · {proxyData.contentType}
                        {proxyData.serverHeader ? ` · Servidor: ${proxyData.serverHeader}` : ""}
                      </p>
                      <h3 className="text-sm md:text-base font-bold text-white">{proxyData.title}</h3>
                    </div>
                    <a
                      href={proxyData.finalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-3 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1"
                    >
                      Sitio original
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {proxyData.description && (
                    <p className="text-xs text-emerald-200/90 leading-relaxed">{proxyData.description}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-emerald-300">Contenido extraído del servidor:</p>
                  <pre className="text-xs font-mono text-emerald-100 bg-[#030906] rounded-2xl p-4 max-h-[380px] overflow-y-auto whitespace-pre-wrap leading-relaxed border border-emerald-500/20">
                    {proxyData.previewText || "(Sin contenido textual disponible)"}
                  </pre>
                </div>

                {proxyData.links.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold text-emerald-300">Enlaces seguros detectados:</p>
                    <div className="flex flex-wrap gap-2">
                      {proxyData.links.slice(0, 12).map((lnk) => (
                        <button
                          key={lnk.uri}
                          type="button"
                          onClick={() => {
                            setAddressInput(lnk.uri);
                            void inspectWithProxy(lnk.uri);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-[#071711] text-[11px] text-emerald-200 hover:bg-emerald-500/20 truncate max-w-[240px]"
                        >
                          {lnk.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* View mode 3: Direct Search Result */}
        {viewMode === "search" && (
          <div className="p-4 md:p-6 space-y-4 min-h-[380px]">
            {searchLoading && (
              <div className="flex flex-col items-center justify-center py-16 space-y-3 text-emerald-300">
                <RefreshCw className="w-8 h-8 animate-spin" />
                <p className="text-xs font-mono">Buscando en red incógnita...</p>
              </div>
            )}
            {searchAnswer && !searchLoading && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                  <h3 className="text-sm font-bold text-emerald-200">Resultados de Búsqueda Incógnita</h3>
                  <button
                    type="button"
                    onClick={() => setViewMode("iframe")}
                    className="text-xs text-emerald-300 hover:underline"
                  >
                    Volver al marco web
                  </button>
                </div>
                <div className="text-xs md:text-sm text-emerald-50/95 leading-relaxed whitespace-pre-line bg-[#030906] p-4 rounded-2xl border border-emerald-500/20">
                  {searchAnswer}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom return button */}
      <div className="flex justify-center pt-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[46px] px-8 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 font-extrabold text-sm shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:brightness-110 transition-all flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a la página principal</span>
        </button>
      </div>
    </div>
  );
}
