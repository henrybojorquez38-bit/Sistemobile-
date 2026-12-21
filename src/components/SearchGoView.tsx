import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Globe,
  Languages,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import {
  ASSETS,
  GREETING_PRESETS,
  TRENDING_TOPICS,
} from "../data/sistemobileData";
import { GreetingCardPreset, MatrixBackgroundId, NavSection, SearchCategoryTab, SearchResponseData } from "../types";
import { AVATAR_PRESETS, AvatarCompanionBubble, AvatarSceneId } from "./AvatarCompanionBubble";
import { CommercialVideoCard } from "./CommercialVideoCard";
import { MatrixPlatformStage } from "./MatrixPlatformStage";
import { PWAInstallButton } from "./PWAInstallControls";
import { ReadAloudBar } from "./ReadAloudBar";
import {
  LiveTelemetryState,
  QUICK_COMMANDS,
  SearchTabMeta,
  TELEMETRIC_SEARCH_TABS,
  TelemetricBar,
} from "./TelemetricBar";
import {
  OptionPageHistoryEntry,
  RamPerformanceStats,
  appendOptionPageHistory,
  cacheResultInRamAndDisk,
  clearOptionPageHistory,
  clearRamCache,
  getRamPerformanceStats,
  lookupRamCache,
  readOptionPageHistory,
  searchOfflineBrownWelft,
} from "../utils/brownWelftEngine";
import {
  WebSearchEngine,
  buildWebSearchUrl,
  classifySearchInput,
  formatShortAiError,
  openExternalInNewTab,
} from "../utils/urlSearch";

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
  incognitoMode?: boolean;
  onCloseAllIncognito?: () => void;
  blockThirdPartyCookiesIncognito?: boolean;
  onToggleThirdPartyCookiesIncognito?: () => void;
  autoEngineAi?: boolean;
  selectedEngineLabel?: string;
  onRecordHistory?: (title: string, url: string) => void;
  onAddFavorite?: (title: string, url: string) => void;
  onSaveDownload?: (filename: string, format: string, content: string, mimeType: string) => void;
  matrixBg?: MatrixBackgroundId;
  onChangeMatrixBg?: (bg: MatrixBackgroundId) => void;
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
  primaryLanguage,
  secondaryLanguage,
  activeResultLanguage,
  onToggleActiveResultLanguage,
  onNavigate,
  enhancedProtection,
  incognitoMode = false,
  onCloseAllIncognito,
  blockThirdPartyCookiesIncognito = true,
  onToggleThirdPartyCookiesIncognito,
  onRecordHistory,
  onAddFavorite,
  onSaveDownload,
  matrixBg = "classic",
  onChangeMatrixBg,
}: SearchGoViewProps) {
  const [query, setQuery] = useState("");
  const [activeSearchTab, setActiveSearchTab] = useState<SearchCategoryTab>("all");
  const [showCategoryPortals, setShowCategoryPortals] = useState(false);
  const [incognitoGuideOpen, setIncognitoGuideOpen] = useState(false);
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
  const [savedFavNotice, setSavedFavNotice] = useState(false);
  const [archImageFailed, setArchImageFailed] = useState(false);
  const [showExplorePage, setShowExplorePage] = useState(false);
  const [showExtraButtons, setShowExtraButtons] = useState(false);
  const [deepAiSearchActive, setDeepAiSearchActive] = useState(false);
  const [webSearchEngine, setWebSearchEngine] = useState<WebSearchEngine>(() => {
    try {
      const saved = window.localStorage.getItem("sm_web_search_engine_v1");
      return saved === "google" ? "google" : "duckduckgo";
    } catch {
      return "duckduckgo";
    }
  });
  const [directActionNotice, setDirectActionNotice] = useState<{
    kind: "url" | "web";
    label: string;
    url: string;
    altUrl?: string;
    altEngine?: WebSearchEngine;
    query?: string;
  } | null>(null);
  const [errorSearchQuery, setErrorSearchQuery] = useState<string | null>(null);
  const [brownOfflineForced, setBrownOfflineForced] = useState(false);
  const [optionHistory, setOptionHistory] = useState<OptionPageHistoryEntry[]>(() => readOptionPageHistory());
  const [ramStats, setRamStats] = useState<RamPerformanceStats>(() => getRamPerformanceStats());
  const [telemetry, setTelemetry] = useState<LiveTelemetryState>(() => ({
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    pingMs: null,
    networkType:
      typeof navigator !== "undefined" &&
      (navigator as unknown as { connection?: { effectiveType?: string } }).connection?.effectiveType
        ? String((navigator as unknown as { connection?: { effectiveType?: string } }).connection?.effectiveType).toUpperCase()
        : "",
    cloudBrainEntries: 0,
    serverRssMb: null,
    soulActive: true,
    engineLabel: typeof navigator !== "undefined" && !navigator.onLine ? "Brown/WELFT · Caché offline" : "Online · En vivo",
  }));

  const [activeAvatarId, setActiveAvatarId] = useState<string>(() => {
    try {
      return window.localStorage.getItem("sm_active_avatar_id_v1") || AVATAR_PRESETS[0].id;
    } catch {
      return AVATAR_PRESETS[0].id;
    }
  });
  const [customAvatarSrc, setCustomAvatarSrc] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem("sm_custom_avatar_dataurl_v1");
    } catch {
      return null;
    }
  });
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [avatarScene, setAvatarScene] = useState<AvatarSceneId>("idle");

  const [micConsentOpen, setMicConsentOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const handleSelectAvatar = (id: string) => {
    setActiveAvatarId(id);
    try {
      window.localStorage.setItem("sm_active_avatar_id_v1", id);
    } catch {
      // Ignore storage errors
    }
  };

  const handleUploadCustomAvatar = (dataUrl: string) => {
    setCustomAvatarSrc(dataUrl);
    try {
      window.localStorage.setItem("sm_custom_avatar_dataurl_v1", dataUrl);
    } catch {
      // Ignore storage quota errors
    }
  };

  const activeAvatarThumb =
    activeAvatarId === "custom-gallery" && customAvatarSrc
      ? customAvatarSrc
      : (AVATAR_PRESETS.find((a) => a.id === activeAvatarId) || AVATAR_PRESETS[0]).src;

  // Live Connection Telemetry & Private Cloud Brain Sync
  useEffect(() => {
    let active = true;
    const pingServer = async () => {
      const onlineNow = navigator.onLine;
      const netConn = (navigator as unknown as { connection?: { effectiveType?: string } }).connection;
      const netLabel = netConn?.effectiveType ? String(netConn.effectiveType).toUpperCase() : "";
      if (!onlineNow) {
        if (!active) return;
        setTelemetry((prev) => ({
          ...prev,
          online: false,
          pingMs: null,
          networkType: netLabel,
          engineLabel: "Brown/WELFT · Caché offline",
        }));
        return;
      }
      const t0 = performance.now();
      try {
        const res = await fetch("/api/telemetry/ping", { signal: AbortSignal.timeout(4000) });
        if (!res.ok) throw new Error("ping failed");
        const data = (await res.json()) as {
          cloudBrainEntries?: number;
          serverRssMb?: number;
          soulActive?: boolean;
        };
        if (!active) return;
        setTelemetry({
          online: true,
          pingMs: Math.max(1, Math.round(performance.now() - t0)),
          networkType: netLabel,
          cloudBrainEntries: Number(data.cloudBrainEntries || 0),
          serverRssMb: typeof data.serverRssMb === "number" ? data.serverRssMb : null,
          soulActive: Boolean(data.soulActive ?? true),
          engineLabel: brownOfflineForced ? "Brown/WELFT · Caché offline" : "Online · En vivo",
        });
      } catch {
        if (!active) return;
        setTelemetry((prev) => ({
          ...prev,
          online: false,
          pingMs: null,
          networkType: netLabel,
          engineLabel: "Brown/WELFT · Caché offline",
        }));
      }
    };

    void pingServer();
    const interval = window.setInterval(() => void pingServer(), 20000);
    const onNetChange = () => void pingServer();
    window.addEventListener("online", onNetChange);
    window.addEventListener("offline", onNetChange);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("online", onNetChange);
      window.removeEventListener("offline", onNetChange);
    };
  }, [brownOfflineForced]);

  const executeSearch = async (
    searchQuery: string,
    targetLang = activeResultLanguage,
    useGo = goMode,
    useDeepAi = deepAiSearchActive,
    tabOverride = activeSearchTab
  ) => {
    let trimmed = searchQuery.trim();
    if (!trimmed) return;

    // Parse quick slash commands directly from the browser bar
    const matchedCmd = QUICK_COMMANDS.find((c) => trimmed.toLowerCase() === c.cmd || trimmed.toLowerCase().startsWith(`${c.cmd} `));
    let effectiveTab = tabOverride;
    if (matchedCmd) {
      effectiveTab = matchedCmd.targetTab;
      setActiveSearchTab(effectiveTab);
      if (effectiveTab === "styles") {
        setShowCategoryPortals(true);
        return;
      }
      trimmed = trimmed.slice(matchedCmd.cmd.length).trim();
      if (!trimmed) {
        setShowCategoryPortals(true);
        searchInputRef.current?.focus();
        return;
      }
      setQuery(trimmed);
    }

    const tabMeta = TELEMETRIC_SEARCH_TABS.find((t) => t.id === effectiveTab) || TELEMETRIC_SEARCH_TABS[0];
    const isPrivate = incognitoMode || effectiveTab === "private_search";

    // Always open direct URLs/domains (e.g., taurus-digital.ai.studio) without invoking AI
    const classified = classifySearchInput(trimmed);
    if (classified.kind === "url") {
      setError(null);
      setErrorSearchQuery(null);
      setResult(null);
      setLastQuery(classified.value);
      openExternalInNewTab(classified.value);
      setDirectActionNotice({
        kind: "url",
        label: classified.value,
        url: classified.value,
      });
      if (!isPrivate) {
        setOptionHistory(
          appendOptionPageHistory(
            {
              title: classified.value,
              url: classified.value,
              tabId: tabMeta.id,
              tabLabel: tabMeta.label,
              source: "online",
            },
            false
          )
        );
        onRecordHistory?.(classified.value, classified.value);
      }
      setAvatarScene("presenting");
      return;
    }

    // AI Mode runs strictly when the user explicitly activates it
    const aiModeRequested = useDeepAi || effectiveTab === "ai_assistant" || effectiveTab === "superagent";
    if (!aiModeRequested) {
      setError(null);
      setErrorSearchQuery(null);
      setResult(null);
      setLastQuery(classified.value);
      const primaryUrl = buildWebSearchUrl(classified.value, webSearchEngine, effectiveTab);
      const altEngine: WebSearchEngine = webSearchEngine === "duckduckgo" ? "google" : "duckduckgo";
      const altUrl = buildWebSearchUrl(classified.value, altEngine, effectiveTab);
      openExternalInNewTab(primaryUrl);
      setDirectActionNotice({
        kind: "web",
        label: classified.value,
        url: primaryUrl,
        altUrl,
        altEngine,
        query: classified.value,
      });
      if (!isPrivate) {
        setOptionHistory(
          appendOptionPageHistory(
            {
              title: classified.value,
              url: primaryUrl,
              tabId: tabMeta.id,
              tabLabel: tabMeta.label,
              source: "online",
            },
            false
          )
        );
        onRecordHistory?.(`${classified.value} (${tabMeta.label})`, primaryUrl);
      }
      setAvatarScene("presenting");
      return;
    }

    setDirectActionNotice(null);
    setLoading(true);
    setError(null);
    setErrorSearchQuery(null);
    setLastQuery(trimmed);
    setAvatarScene("searching");
    setSavedFavNotice(false);

    // 1) Fast RAM Cache check when not private
    if (!isPrivate) {
      const ramHit = lookupRamCache(trimmed, effectiveTab, targetLang);
      if (ramHit && (brownOfflineForced || !navigator.onLine)) {
        const cachedResp: SearchResponseData = {
          answer: ramHit.answer,
          sources: ramHit.sources,
          goMode: false,
          deepAiMode: false,
          searchTab: effectiveTab,
          language: targetLang,
          metrics: { deliveredKb: 0, baselineKb: 42, savedPercent: 100 },
        };
        setResult(cachedResp);
        setRamStats(getRamPerformanceStats());
        setAvatarScene("presenting");
        setLoading(false);
        return;
      }
    }

    // 2) Forced or automatic Brown/WELFT Offline fallback
    if (brownOfflineForced || !navigator.onLine) {
      const offlineHit = searchOfflineBrownWelft(trimmed, effectiveTab);
      if (offlineHit) {
        const offlineResp: SearchResponseData = {
          answer: `[Motor Brown/WELFT · Caché local sin conexión]\n\n${offlineHit.answer}`,
          sources: offlineHit.sources,
          goMode: true,
          deepAiMode: false,
          searchTab: effectiveTab,
          language: targetLang,
          metrics: { deliveredKb: 0, baselineKb: 48, savedPercent: 100 },
        };
        setResult(offlineResp);
        setOptionHistory(
          appendOptionPageHistory(
            {
              title: trimmed,
              url: offlineHit.sources[0]?.uri || `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`,
              tabId: effectiveTab,
              tabLabel: tabMeta.label,
              source: "brown_welft",
            },
            isPrivate
          )
        );
      } else {
        setError(
          "Sin conexión (Brown/WELFT): no hay datos guardados aún para esta consulta. Conéctate a Wi-Fi o datos una vez para almacenarla en la memoria local."
        );
      }
      setRamStats(getRamPerformanceStats());
      setAvatarScene("presenting");
      setLoading(false);
      return;
    }

    const effectiveDeepAi = true;

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          goMode: false,
          deepAiMode: effectiveDeepAi,
          searchTab: effectiveTab,
          incognitoMode: isPrivate,
          language: targetLang,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const rawErr = typeof data?.error === "string" ? data.error : "";
        setErrorSearchQuery(trimmed);
        throw new Error(formatShortAiError(rawErr, response.status, targetLang === "Inglés" ? "en" : "es"));
      }
      const typedData = data as SearchResponseData;
      setResult(typedData);
      cacheResultInRamAndDisk(trimmed, effectiveTab, targetLang, typedData, isPrivate);
      setRamStats(getRamPerformanceStats());
      setAvatarScene("presenting");

      if (!isPrivate) {
        setOptionHistory(
          appendOptionPageHistory(
            {
              title: trimmed,
              url: typedData.sources[0]?.uri || `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`,
              tabId: effectiveTab,
              tabLabel: tabMeta.label,
              source: "online",
            },
            false
          )
        );
        setTelemetry((prev) => ({ ...prev, cloudBrainEntries: prev.cloudBrainEntries + 1 }));
        if (onRecordHistory) {
          onRecordHistory(
            `${trimmed} (${tabMeta.label})`,
            `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
          );
        }
      }
    } catch (err) {
      // Automatic fallback to Brown/WELFT offline store on network failure
      const offlineHit = searchOfflineBrownWelft(trimmed, effectiveTab);
      if (offlineHit) {
        setResult({
          answer: `[Respaldo automático Brown/WELFT · Caché local]\n\n${offlineHit.answer}`,
          sources: offlineHit.sources,
          goMode: true,
          deepAiMode: false,
          searchTab: effectiveTab,
          language: targetLang,
          metrics: { deliveredKb: 0, baselineKb: 48, savedPercent: 100 },
        });
        setRamStats(getRamPerformanceStats());
        setAvatarScene("presenting");
      } else {
        setErrorSearchQuery(trimmed);
        setError(
          formatShortAiError(
            err instanceof Error ? err.message : "",
            undefined,
            targetLang === "Inglés" ? "en" : "es"
          )
        );
        setAvatarScene("idle");
      }
    } finally {
      setLoading(false);
    }
  };

  // Re-run search automatically if user flips active dual language while viewing a result
  useEffect(() => {
    if (result && lastQuery && deepAiSearchActive && result.language !== activeResultLanguage) {
      void executeSearch(lastQuery, activeResultLanguage, goMode, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeResultLanguage]);

  const startVoiceRecognition = () => {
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

  const handleVoiceSearch = () => {
    setVoiceNote(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    setMicConsentOpen((prev) => !prev);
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const rawErr = typeof data?.error === "string" ? data.error : "";
        throw new Error(formatShortAiError(rawErr, res.status, activeResultLanguage === "Inglés" ? "en" : "es"));
      }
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
      setError(
        formatShortAiError(
          err instanceof Error ? err.message : "",
          undefined,
          activeResultLanguage === "Inglés" ? "en" : "es"
        )
      );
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

  if (showExplorePage) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setShowExplorePage(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="Volver al buscador"
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Volver
          </button>
          <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Explora tendencias y felicitaciones
          </span>
        </div>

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
                      setShowExplorePage(false);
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
                      setShowExplorePage(false);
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
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24 md:pb-4">
      {/* Hero Omnibox & Matrix Stage */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/65 backdrop-blur-md p-5 md:p-7 shadow-sm space-y-5">
        <MatrixPlatformStage
          onNavigate={onNavigate}
          topActions={
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
                {/* Left row buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate("aistudio")}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    AIStudio Móvil
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("aihub")}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-sky-400/50 bg-slate-900/85 backdrop-blur-md text-xs font-semibold text-sky-200 hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md"
                  >
                    <Globe className="w-3.5 h-3.5 text-sky-400" />
                    Hub IA y PDF
                  </button>
                </div>

                {/* Right side: canonical Modo IA toggle + Avatar */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const nextMode = !deepAiSearchActive;
                      setDeepAiSearchActive(nextMode);
                      if (nextMode && query.trim()) {
                        void executeSearch(query, activeResultLanguage, false, true);
                      } else {
                        searchInputRef.current?.focus();
                      }
                    }}
                    aria-pressed={deepAiSearchActive}
                    title="Búsqueda detallada en tiempo real (Google, Chrome y Wikipedia)"
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md ${
                      deepAiSearchActive
                        ? "border-emerald-400 bg-emerald-500 text-slate-950"
                        : "border-sky-400/50 bg-slate-900/90 text-sky-100 hover:bg-slate-800"
                    }`}
                  >
                    <span>🔍💻</span>
                    <span>Modo IA</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAvatarPickerOpen(true)}
                    aria-label="Cambiar avatar"
                    title="Cambiar avatar y escenas"
                    className="min-h-[38px] px-2.5 py-1 rounded-xl border border-sky-400/60 bg-slate-900/90 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md"
                  >
                    <img
                      src={activeAvatarThumb}
                      alt="Avatar activo"
                      className="w-6 h-6 rounded-full object-cover border border-sky-400/70"
                    />
                    <span>Avatar</span>
                  </button>
                </div>
              </div>
              <p className="sm:hidden text-[10px] text-center text-sky-200/80 select-none">
                ← Desliza para ver todas las opciones →
              </p>
            </div>
          }
        >
          {/* Search Omnibox */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executeSearch(query);
            }}
            className="space-y-2.5"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl border border-sky-400/50 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md shadow-[0_8px_30px_rgba(2,6,23,0.65)] focus-within:border-sky-300 transition-colors">
              <div className="flex items-center gap-2.5 flex-1 px-2 min-w-0">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onPaste={() => setAvatarScene("typing_laptop")}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuery(val);
                    setAvatarScene(val.trim().length > 0 ? "typing_laptop" : "idle");
                  }}
                  placeholder={
                    brownOfflineForced || !telemetry.online
                      ? "Buscar en caché offline Brown/WELFT..."
                      : deepAiSearchActive
                        ? "Modo IA activo: pregunta o busca con IA..."
                        : "Escribe una dirección (ej. taurus-digital.ai.studio) o busca en la web..."
                  }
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
                      : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate("lens")}
                  title="Abrir Google Lens"
                  aria-label="Abrir Google Lens"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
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

            {micConsentOpen && !listening && (
              <div className="rounded-2xl border border-sky-400/50 bg-slate-950/90 text-slate-100 p-3 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg">
                <p className="leading-relaxed max-w-2xl">
                  <strong>¿Permitir acceso al micrófono?</strong> Se usará únicamente para dictar tu búsqueda ahora; permanece apagado por defecto.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMicConsentOpen(false)}
                    className="min-h-[34px] px-3 rounded-xl border border-slate-600 text-slate-200 font-semibold hover:bg-slate-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMicConsentOpen(false);
                      startVoiceRecognition();
                    }}
                    className="min-h-[34px] px-3.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
                  >
                    Permitir voz
                  </button>
                </div>
              </div>
            )}

            {voiceNote && <p className="text-xs text-amber-300 bg-slate-950/70 px-3 py-1.5 rounded-lg inline-block">{voiceNote}</p>}
          </form>
        </MatrixPlatformStage>

        {/* Bare silent half-size video directly below the browser bar */}
        <CommercialVideoCard />

        {/* 14 Synchronized Telemetric Buttons + Brown/WELFT + RAM + Cloud Soul & Memory + History */}
        <TelemetricBar
          activeTab={activeSearchTab}
          onSelectTab={(tabId) => {
            setActiveSearchTab(tabId);
            setShowCategoryPortals(true);
            if (tabId === "ai_assistant" || tabId === "superagent") {
              setDeepAiSearchActive(true);
            } else {
              setDeepAiSearchActive(false);
            }
          }}
          showPanel={showCategoryPortals}
          onClosePanel={() => setShowCategoryPortals(false)}
          onRunTabQuery={(tabMeta: SearchTabMeta) => {
            const qToRun = query.trim() || lastQuery.trim() || tabMeta.defaultQuery;
            setQuery(qToRun);
            void executeSearch(qToRun, activeResultLanguage, goMode, deepAiSearchActive, tabMeta.id);
          }}
          onOpenPortal={(title, uri, tabMeta) => {
            const isPrivate = incognitoMode || activeSearchTab === "private_search";
            setOptionHistory(
              appendOptionPageHistory(
                {
                  title,
                  url: uri,
                  tabId: tabMeta.id,
                  tabLabel: tabMeta.label,
                  source: brownOfflineForced || !telemetry.online ? "brown_welft" : "online",
                },
                isPrivate
              )
            );
          }}
          onApplyCommand={(cmd, targetTab) => {
            setActiveSearchTab(targetTab);
            if (targetTab === "styles") {
              setShowCategoryPortals(true);
              return;
            }
            setQuery(`${cmd} `);
            searchInputRef.current?.focus();
          }}
          optionHistory={optionHistory}
          onClearOptionHistory={() => setOptionHistory(clearOptionPageHistory())}
          onClearRam={() => {
            clearRamCache();
            setRamStats(getRamPerformanceStats());
          }}
          ramStats={ramStats}
          telemetry={telemetry}
          brownOfflineForced={brownOfflineForced}
          onToggleBrownOffline={() => setBrownOfflineForced((prev) => !prev)}
          matrixBg={matrixBg}
          onChangeMatrixBg={(bg) => onChangeMatrixBg?.(bg)}
        />

        {/* Skaner INC-cr Incognito Banner when active */}
        {incognitoMode && (
          <div className="rounded-2xl border border-purple-500/40 bg-slate-950 text-slate-100 p-4 space-y-3 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <EyeOff className="w-5 h-5 text-purple-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">
                    Navega en modo Incógnito — Skaner INC-cr
                  </p>
                  <p className="text-[11px] text-purple-200/80">
                    INC-cr (Incógnito-Cloud Run) · Sesión independiente sin historial guardado en este dispositivo
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onToggleThirdPartyCookiesIncognito && (
                  <button
                    type="button"
                    onClick={onToggleThirdPartyCookiesIncognito}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      blockThirdPartyCookiesIncognito
                        ? "border-purple-400/50 bg-purple-950/60 text-purple-200"
                        : "border-amber-400/60 bg-amber-950/60 text-amber-200"
                    }`}
                  >
                    {blockThirdPartyCookiesIncognito
                      ? "Cookies 3.os bloqueadas"
                      : "Cookies 3.os permitidas temporalmente"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIncognitoGuideOpen((prev) => !prev)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  {incognitoGuideOpen ? "Ocultar guía" : "Información Skaner INC-cr"}
                </button>

                {onCloseAllIncognito && (
                  <button
                    type="button"
                    onClick={onCloseAllIncognito}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    Cerrar incógnito
                  </button>
                )}
              </div>
            </div>

            {incognitoGuideOpen && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs text-slate-300 space-y-2 leading-relaxed">
                <p>
                  Puedes navegar por la Web de forma más privada con el modo Incógnito de <strong>Skaner INC-cr</strong> (Incógnito-Cloud Run). El modo Incógnito limita lo que se guarda en tu dispositivo.
                </p>
                <p>
                  Cuando abres una ventana de incógnito, Skaner INC-cr inicia una sesión de navegación independiente. Tu sesión finaliza cuando cierras todas las ventanas de incógnito. Skaner INC-cr no accede automáticamente a tu cuenta ni conserva datos de sitios o registros de navegación al finalizar.
                </p>
                <p>
                  Los favoritos y la lista de lectura que guardes estarán en tus sesiones normales, y los archivos descargados permanecen en tu dispositivo hasta que los borres. Las cookies de terceros se bloquean por defecto y puedes permitirlas temporalmente si un sitio lo requiere.
                </p>
                <p className="text-slate-400">
                  Cómo bloquear: Más ⋮ → Configuración → Privacidad y seguridad → «Bloquear las ventanas de incógnito cuando abandonas Skaner INC-cr». Cómo cerrar: Alternar pestañas → Pestañas de incógnito → Cerrar ✕, o Más ⋮ → «Cerrar todas las pestañas de incógnito».
                </p>
              </div>
            )}
          </div>
        )}

        {/* Clean Primary Action Row: Only "Ir a Studio Apps" + "+" button to access the rest */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate("studio")}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Layers className="w-4 h-4" />
            Ir a Studio Apps
          </button>

          <button
            type="button"
            onClick={() => setShowExtraButtons((prev) => !prev)}
            aria-expanded={showExtraButtons}
            aria-label={showExtraButtons ? "Ocultar los demás botones" : "Acceder a los demás botones del cuadro"}
            title={showExtraButtons ? "Ocultar botones" : "Más botones"}
            className="min-h-[44px] min-w-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-sky-400/50 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-sky-200 text-sm font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5"
          >
            {showExtraButtons ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>
        </div>

        {/* Extra Options Panel (revealed only when "+" is clicked) */}
        {showExtraButtons && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => onNavigate("traductor")}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
              >
                <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Traductor
              </button>
              <button
                type="button"
                onClick={() => onNavigate("seguridad")}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Seguridad
              </button>
            </div>

            {/* Bottom-left corner button "Explora" redirecting to Explore & Greetings */}
            <div className="flex justify-start pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowExplorePage(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-2"
              >
                <TrendingUp className="w-4 h-4" />
                Explora
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Direct URL / Normal Web Search Banner (no AI required) */}
      {directActionNotice && (
        <div className="rounded-2xl border border-sky-400/40 bg-white/95 dark:bg-slate-900/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-bold text-sky-600 dark:text-sky-400">
              {directActionNotice.kind === "url"
                ? "Dirección directa (pestaña nueva)"
                : `${webSearchEngine === "google" ? "Google" : "DuckDuckGo"} · Búsqueda web (sin IA)`}
            </p>
            <p className="text-sm font-mono text-slate-900 dark:text-slate-100 truncate">
              {directActionNotice.label}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={directActionNotice.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>
                {directActionNotice.kind === "url"
                  ? "Abrir sitio"
                  : webSearchEngine === "google"
                    ? "Google"
                    : "DuckDuckGo"}
              </span>
            </a>
            {directActionNotice.kind === "web" && directActionNotice.altUrl && directActionNotice.altEngine && (
              <a
                href={directActionNotice.altUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  const nextEngine = directActionNotice.altEngine!;
                  setWebSearchEngine(nextEngine);
                  try {
                    window.localStorage.setItem("sm_web_search_engine_v1", nextEngine);
                  } catch {
                    // Ignore storage errors
                  }
                }}
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{directActionNotice.altEngine === "google" ? "Google" : "DuckDuckGo"}</span>
              </a>
            )}
            {directActionNotice.kind === "web" && directActionNotice.query && (
              <button
                type="button"
                onClick={() => {
                  setDeepAiSearchActive(true);
                  void executeSearch(directActionNotice.query!, activeResultLanguage, false, true);
                }}
                className="min-h-[40px] px-3.5 rounded-xl border border-sky-400/50 bg-slate-900 text-sky-200 text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Modo IA</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDirectActionNotice(null)}
              aria-label="Cerrar aviso"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search Results Area */}
      {error && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          {errorSearchQuery && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={buildWebSearchUrl(errorSearchQuery, "duckduckgo", activeSearchTab)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>DuckDuckGo</span>
              </a>
              <a
                href={buildWebSearchUrl(errorSearchQuery, "google", activeSearchTab)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-blue-700"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Google</span>
              </a>
            </div>
          )}
        </div>
      )}

      {result && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {result.deepAiMode
                  ? "Modo IA 🔍💻 · Google, Chrome y Wikipedia en tiempo real"
                  : result.goMode
                    ? "Google Go Ligero"
                    : "Búsqueda Google"}{" "}
                · {result.language} · {result.metrics.deliveredKb} KB transferidos
                {result.goMode && ` (ahorro del ${result.metrics.savedPercent}% frente a ${result.metrics.baselineKb} KB)`}
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Resultados para «{lastQuery}»
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onAddFavorite && (
                <button
                  type="button"
                  onClick={() => {
                    onAddFavorite(
                      lastQuery,
                      result.sources[0]?.uri || `https://www.google.com/search?q=${encodeURIComponent(lastQuery)}`
                    );
                    setSavedFavNotice(true);
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  {savedFavNotice ? "Guardado en Favoritos" : "Guardar favorito"}
                </button>
              )}

              {onSaveDownload && (
                <button
                  type="button"
                  onClick={() => {
                    const slug = lastQuery.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32) || "busqueda";
                    onSaveDownload(
                      `${slug}.txt`,
                      "txt",
                      `${lastQuery}\n\n${result.answer}`,
                      "text/plain;charset=utf-8"
                    );
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Descargar resultado
                </button>
              )}

              <button
                type="button"
                onClick={onToggleActiveResultLanguage}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Cambiar a {activeResultLanguage === primaryLanguage ? secondaryLanguage : primaryLanguage}
              </button>
            </div>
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

      {/* Discover section now accessed via "Explora" button inside "+" */}

      {/* Movable Large Avatar Bubble with Scene Clips & Gallery Upload */}
      <AvatarCompanionBubble
        activeAvatarId={activeAvatarId}
        customAvatarSrc={customAvatarSrc}
        onSelectAvatar={handleSelectAvatar}
        onUploadCustomAvatar={handleUploadCustomAvatar}
        scene={avatarScene}
        onChangeScene={setAvatarScene}
        pickerOpen={avatarPickerOpen}
        onOpenPicker={() => setAvatarPickerOpen(true)}
        onClosePicker={() => setAvatarPickerOpen(false)}
      />
    </div>
  );
}
