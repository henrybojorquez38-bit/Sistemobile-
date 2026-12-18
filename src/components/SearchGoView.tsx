import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  ASSETS,
  FAVORITE_SHORTCUTS,
  GREETING_PRESETS,
  SUPPORTED_LANGUAGES,
  TRENDING_TOPICS,
} from "../data/sistemobileData";
import { GreetingCardPreset, NavSection, SearchResponseData } from "../types";
import { MatrixPlatformStage } from "./MatrixPlatformStage";
import { PWAInstallButton } from "./PWAInstallControls";
import { ReadAloudBar } from "./ReadAloudBar";

interface SearchGoViewProps {
  goMode: boolean;
  onToggleGoMode: (next: boolean) => void;
  primaryLanguage: string;
  secondaryLanguage: string;
  activeResultLanguage: string;
  onChangeSecondaryLanguage: (lang: string) => void;
  onToggleActiveResultLanguage: () => void;
  onNavigate: (section: NavSection, initialPrompt?: string) => void;
  enhancedProtection: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const PALETTE_STYLES: Record<GreetingCardPreset["palette"], string> = {
  cobalt: "from-blue-600 via-indigo-600 to-sky-700 text-white",
  emerald: "from-emerald-600 via-teal-600 to-cyan-700 text-white",
  amber: "from-amber-500 via-orange-500 to-rose-500 text-white",
  rose: "from-rose-600 via-pink-600 to-fuchsia-700 text-white",
};

export function SearchGoView({
  goMode,
  onToggleGoMode,
  primaryLanguage,
  secondaryLanguage,
  activeResultLanguage,
  onChangeSecondaryLanguage,
  onToggleActiveResultLanguage,
  onNavigate,
  enhancedProtection,
}: SearchGoViewProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponseData | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState<string>("");
  const [discoverTab, setDiscoverTab] = useState<"tendencias" | "felicitaciones">("tendencias");
  const [greetings, setGreetings] = useState<GreetingCardPreset[]>(GREETING_PRESETS);
  const [greetingPrompt, setGreetingPrompt] = useState("");
  const [creatingGreeting, setCreatingGreeting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [archImageFailed, setArchImageFailed] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const executeSearch = async (searchQuery: string, targetLang = activeResultLanguage, useGo = goMode) => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setLastQuery(trimmed);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          goMode: useGo,
          language: targetLang,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo completar la búsqueda.");
      }
      setResult(data as SearchResponseData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de conexión al buscar.");
    } finally {
      setLoading(false);
    }
  };

  // Re-run search automatically if user flips active dual language while viewing a result
  useEffect(() => {
    if (result && lastQuery && result.language !== activeResultLanguage) {
      void executeSearch(lastQuery, activeResultLanguage, goMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeResultLanguage]);

  const handleVoiceSearch = () => {
    setVoiceNote(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote("El reconocimiento de voz no está disponible en este navegador. Escribe tu búsqueda arriba.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = activeResultLanguage === "Inglés" ? "en-US" : "es-ES";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setQuery(transcript);
        void executeSearch(transcript);
      }
      setListening(false);
    };

    recognition.onerror = () => {
      setVoiceNote("No se pudo captar audio del micrófono. Verifica los permisos e inténtalo de nuevo.");
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleCreateCustomGreeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!greetingPrompt.trim()) return;
    setCreatingGreeting(true);
    try {
      const res = await fetch("/api/ai-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "greeting",
          language: activeResultLanguage,
          messages: [{ role: "user", content: greetingPrompt.trim() }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear la felicitación.");
      const g = data.greeting as { headline?: string; message?: string; palette?: string };
      const validPalette =
        g.palette === "emerald" || g.palette === "amber" || g.palette === "rose" ? g.palette : "cobalt";
      const nextCard: GreetingCardPreset = {
        id: `greet-${Date.now()}`,
        category: "Personalizada",
        headline: g.headline || "Con los mejores deseos",
        message: g.message || greetingPrompt.trim(),
        palette: validPalette,
      };
      setGreetings((prev) => [nextCard, ...prev]);
      setGreetingPrompt("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar felicitación.");
    } finally {
      setCreatingGreeting(false);
    }
  };

  const handleCopyGreeting = async (card: GreetingCardPreset) => {
    const shareText = `${card.headline}\n\n${card.message}\n— Enviado desde Sistemobile`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(card.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Omnibox & Google Go Engine */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Navegador rápido y seguro · {goMode ? "Google Go 12 MB · Ahorro 40% datos" : "Chrome Completo"} ·{" "}
                {enhancedProtection ? "Protección Mejorada activa" : "Protección Estándar"}
              </p>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-tight">
                Todo lo posible en la Web, más rápido desde Sistemobile
              </h1>
              <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Busca con tu voz o texto, cambia al instante a Google Go para ahorrar datos en conexiones lentas y alterna resultados entre dos idiomas con un toque.
              </p>
            </div>

            {/* Search Omnibox */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void executeSearch(query);
              }}
              className="space-y-3"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus-within:border-blue-600 dark:focus-within:border-blue-400 transition-colors">
                <div className="flex items-center gap-2.5 flex-1 px-2 min-w-0">
                  <Search className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar en Google o escribir una consulta..."
                    className="w-full bg-transparent text-sm md:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none min-h-[44px]"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={handleVoiceSearch}
                    title="Buscar con tu voz"
                    aria-label="Buscar con tu voz"
                    className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${
                      listening
                        ? "bg-rose-600 text-white"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate("lens")}
                    title="Abrir Google Lens"
                    aria-label="Abrir Google Lens"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Buscar
                  </button>
                </div>
              </div>

              {voiceNote && <p className="text-xs text-amber-700 dark:text-amber-400">{voiceNote}</p>}
            </form>

            {/* Interactive Controls Row: Google Go Toggle + Dual Language Switch + AI Mode shortcut */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* Mode Segmented Button */}
                <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => onToggleGoMode(false)}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      !goMode
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Chrome Completo
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleGoMode(true)}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      goMode
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Google Go (-40% datos)
                  </button>
                </div>

                {/* Dual Language Quick Switcher */}
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={onToggleActiveResultLanguage}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    title="Alternar idioma de resultados"
                  >
                    <Languages className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    {activeResultLanguage}
                  </button>
                  <select
                    aria-label="Configurar segundo idioma"
                    value={secondaryLanguage}
                    onChange={(e) => onChangeSecondaryLanguage(e.target.value)}
                    className="min-h-[40px] bg-transparent text-xs font-medium text-slate-600 dark:text-slate-300 px-2 focus:outline-none cursor-pointer"
                  >
                    {SUPPORTED_LANGUAGES.filter((l) => l !== primaryLanguage).map((lang) => (
                      <option key={lang} value={lang} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                        2.º idioma: {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => onNavigate("aistudio")}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Smartphone className="w-4 h-4" />
                  AIStudio Móvil
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("aihub")}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-sky-400/40 text-xs font-semibold text-slate-800 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Globe className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Hub IA y PDF
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("ia", query.trim() || undefined)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Abrir en Modo IA
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Matrix Cloud Server Network Platform Stage */}
          <div className="lg:col-span-4">
            <MatrixPlatformStage onNavigate={onNavigate} />
          </div>
        </div>
      </section>

      {/* Search Results Area */}
      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {result && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {result.goMode ? "Google Go Ligero" : "Búsqueda Google"} · {result.language} ·{" "}
                {result.metrics.deliveredKb} KB transferidos
                {result.goMode && ` (ahorro del ${result.metrics.savedPercent}% frente a ${result.metrics.baselineKb} KB)`}
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Resultados para «{lastQuery}»
              </h2>
            </div>

            <button
              type="button"
              onClick={onToggleActiveResultLanguage}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Cambiar a {activeResultLanguage === primaryLanguage ? secondaryLanguage : primaryLanguage}
            </button>
          </div>

          <div className="prose prose-slate dark:prose-invert max-w-none text-sm md:text-base leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-200">
            {result.answer}
          </div>

          {/* Read Aloud with live word highlighting */}
          <ReadAloudBar text={result.answer} language={result.language} />

          {/* Grounded Web Sources */}
          {result.sources.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Fuentes verificadas en la Web
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-400 transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {src.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                        {src.uri}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Apps Bar */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Tus aplicaciones y sitios favoritos
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Todo desde Sistemobile
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {FAVORITE_SHORTCUTS.map((app) => (
            <button
              key={app.name}
              type="button"
              onClick={() => {
                if (app.query) {
                  setQuery(app.query);
                  void executeSearch(app.query);
                } else {
                  onNavigate(app.targetSection);
                }
              }}
              className="min-h-[84px] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-blue-400 text-left transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{app.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{app.subtitle}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Dedicated AIStudio Companion Launch Button */}
        <button
          type="button"
          onClick={() => onNavigate("aistudio")}
          className="w-full min-h-[64px] rounded-2xl border border-blue-500/40 dark:border-sky-400/45 bg-white dark:bg-slate-900 hover:bg-blue-50/50 dark:hover:bg-sky-950/40 px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-left transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm md:text-base font-bold text-slate-900 dark:text-white">
                Tu compañero móvil definitivo para la IA. ¡Crea, gestiona y controla sobre la marcha!
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                AIStudio sistemobile · Modo enfoque móvil, bloc de notas, portapapeles en un clic y memoria de sesión inteligente
              </p>
            </div>
          </div>
          <span className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
            Abrir AIStudio
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </section>

      {/* Discover & Greetings Section (Segmented Switch) */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Explora tendencias y felicitaciones
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Descubre temas populares con un clic o comparte tarjetas listas para tus conversaciones
            </p>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setDiscoverTab("tendencias")}
              className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                discoverTab === "tendencias"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Tendencias
            </button>
            <button
              type="button"
              onClick={() => setDiscoverTab("felicitaciones")}
              className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                discoverTab === "felicitaciones"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Imágenes y Felicitaciones
            </button>
          </div>
        </div>

        {discoverTab === "tendencias" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Editorial Discover Feature Card */}
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col bg-slate-50 dark:bg-slate-950">
              <div className="relative h-48 bg-slate-200 dark:bg-slate-800">
                {!archImageFailed ? (
                  <img
                    src={ASSETS.discoverArch}
                    alt="Pabellón arquitectónico contemporáneo junto al agua"
                    referrerPolicy="no-referrer"
                    onError={() => setArchImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 text-slate-600 dark:text-slate-300 text-sm font-medium">
                    Arquitectura Bioclimática
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Selección editorial · Diseño urbano
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Bibliotecas y espacios públicos diseñados para ahorrar energía
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const q = "Arquitectura bioclimática en bibliotecas y edificios públicos modernos";
                    setQuery(q);
                    void executeSearch(q);
                  }}
                  className="min-h-[44px] w-full px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  <TrendingUp className="w-4 h-4" />
                  Explorar tema ahora
                </button>
              </div>
            </div>

            {/* Trending List */}
            <div className="lg:col-span-7 divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/50">
              {TRENDING_TOPICS.map((topic, index) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => {
                    setQuery(topic.query);
                    void executeSearch(topic.query);
                  }}
                  className="w-full min-h-[60px] px-5 py-3.5 text-left hover:bg-white dark:hover:bg-slate-900 transition-colors flex items-center justify-between gap-4 first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-xs font-mono tabular-nums text-slate-400 w-5 shrink-0">
                      0{index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {topic.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {topic.category} · Tendencia en tiempo real
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <form onSubmit={handleCreateCustomGreeting} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={greetingPrompt}
                onChange={(e) => setGreetingPrompt(e.target.value)}
                placeholder="Ej. Felicitación de aniversario para mis padres o saludo de fin de semana..."
                className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={creatingGreeting}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {creatingGreeting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Crear tarjeta con IA
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {greetings.map((card) => (
                <div
                  key={card.id}
                  className={`rounded-2xl p-6 bg-gradient-to-br ${PALETTE_STYLES[card.palette]} flex flex-col justify-between gap-5`}
                >
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-white/80">{card.category}</p>
                    <h3 className="text-xl font-bold text-white leading-snug">{card.headline}</h3>
                    <p className="text-sm text-white/90 leading-relaxed">{card.message}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/20">
                    <span className="text-xs text-white/80">Lista para compartir</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyGreeting(card)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedId === card.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === card.id ? "Copiada" : "Copiar texto"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Trust Strip (Clean Unboxed Metrics) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Zap className="w-4 h-4" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">Google Go Ligero</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Con 12 MB de peso, ahorra espacio en tu teléfono y hasta 40% de datos móviles en redes lentas.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">Cifrado de extremo a extremo</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Protege tus favoritos, enlaces verificados y pestañas sincronizadas entre teléfono, tablet y computadora.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">IA y Lectura en Voz Alta</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Escucha resultados palabra por palabra y gestiona tareas automáticamente desde Modo IA.
          </p>
        </div>
      </section>
    </div>
  );
}
