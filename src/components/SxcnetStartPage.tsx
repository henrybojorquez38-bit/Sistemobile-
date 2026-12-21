import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Camera,
  Check,
  Code2,
  Compass,
  ExternalLink,
  EyeOff,
  FileText,
  Flame,
  Globe,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  Loader2,
  Menu,
  Mic,
  MicOff,
  Palette,
  Plane,
  Plus,
  Search,
  Send,
  Server,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import {
  BOT_AIRPORT_DOOR,
  BROWSER_EXTERNAL_DOORS,
  ECOSYSTEM_NODES,
  HomeSectionId,
  PLATFORM_TOOL_DOORS,
  SECTION_CARDS_META,
  STUDIO_DOORS,
  StyleThemeId,
  UiLang,
  WWBOOK_I18N,
  WWBOOK_STYLES,
} from "../data/wwbookConfig";
import { User } from "firebase/auth";
import { MuseMessage, NavSection, SearchResponseData, StudioMinomusSession, WebExploreResult } from "../types";
import {
  STUDIO_SUBSCRIPTION_URL,
  StudioMinomusAccessModal,
  StudioMinomusConfirmPayload,
  StudioMinomusLoginPayload,
  StudioMinomusSettingsCard,
} from "./StudioMinomusModals";
import { CommercialVideoCard } from "./CommercialVideoCard";
import { WelftIncognitoStudioView } from "./WelftIncognitoStudioView";
import {
  WebSearchEngine,
  buildWebSearchUrl,
  classifySearchInput,
  formatShortAiError,
  openExternalInNewTab,
} from "../utils/urlSearch";
import { matchesDoorQuery } from "../utils/doorSynonyms";

interface SxcnetStartPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onEnterPlatform: (section?: NavSection, initialPrompt?: string) => void;
  onOpenPlatformFunctions: () => void;
  onOpenTabsDrawer: () => void;
  language: string;
  tabsCount: number;
  user: User | null;
  authLoading: boolean;
  onSignInGoogle: () => void;
  studioMinomusSession: StudioMinomusSession | null;
  onLoginStudioMinomus: (payload: StudioMinomusLoginPayload) => Promise<void>;
  onConfirmStudioMinomusSettings: (payload: StudioMinomusConfirmPayload) => Promise<void>;
  onLogoutStudioMinomus: () => Promise<void>;
  onOpenAjustesDrawer: (focusStudioMinomus?: boolean) => void;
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

interface SearchableDoor {
  id: string;
  name: string;
  sectionId: HomeSectionId;
  sectionLabelEs: string;
  sectionLabelEn: string;
  tagEs: string;
  tagEn: string;
  keywords: string;
  url?: string;
  pending?: boolean;
  demo?: boolean;
  onSelectInternal?: () => void;
}

const START_HERO_IMAGE =
  "/assets/aistudio/Meta_AI_AQOTXY_zs0RtR1QmTUn84MZNaYVQMmg0fpQQsP3B9p4NAdI5Xc3bfytohV1bQhEaF-_umRpcaPpZS2YX10ACz3bL_20261209_194922_38917c8b.jpg";
const WELFT_HERO_IMAGE = "/assets/aistudio/1000012098_20_p69w_40306d36.jpg";
const MUSE_MEMORY_PDF = "/assets/aistudio/MEMORY_8264974e.pdf";
const MUSE_SOUL_PDF = "/assets/aistudio/SOUL_fa33a030.pdf";
const DUO_HERO_VIDEO_SRC = "/assets/aistudio/05eeb4f818f282d5a2ece4a0d75c53de_73b9b7b9.mp4";

const STYLE_STORAGE_KEY = "sm_wwbook_style_v1";
const LANG_STORAGE_KEY = "sm_wwbook_lang_v1";

const IMAGE_TRENDING_SEARCHES = [
  "allan perez bajista coda",
  "no circula contingencia ambiental cdmx",
  "ofertas martimiércoles chedraui",
  "futbol palmeras vs toluca",
  "actualizacion gta vi",
  "sorteo mayor loteria nacional",
];

const PUBLIC_WEB_PRESETS = [
  { label: "sxcaner.company", url: "https://sxcaner.company" },
  { label: "wikipedia.org", url: "https://es.wikipedia.org" },
  { label: "arxiv.org", url: "https://arxiv.org" },
  { label: "github.com", url: "https://github.com" },
  { label: "jsonplaceholder API", url: "https://jsonplaceholder.typicode.com/todos/1" },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readLocalString<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
    return (allowed as readonly string[]).includes(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

const SECTION_ICONS: Record<HomeSectionId, typeof Server> = {
  nodes: Server,
  browsers: Compass,
  studios: Code2,
  bots: Plane,
  wallet: Wallet,
  tools: Wrench,
  musa: Sparkles,
  settings: SlidersHorizontal,
};

export function SxcnetStartPage({
  darkMode,
  onToggleDarkMode,
  onEnterPlatform,
  onOpenPlatformFunctions,
  onOpenTabsDrawer,
  language,
  tabsCount,
  user,
  authLoading,
  onSignInGoogle,
  studioMinomusSession,
  onLoginStudioMinomus,
  onConfirmStudioMinomusSettings,
  onLogoutStudioMinomus,
  onOpenAjustesDrawer,
}: SxcnetStartPageProps) {
  // Navigation inside Clean Home: null = Clean Home, otherwise opens ONLY that section
  const [activeHomeSection, setActiveHomeSection] = useState<HomeSectionId | null>(null);
  const [showMainSectionsHub, setShowMainSectionsHub] = useState(false);
  const [showBotAirport, setShowBotAirport] = useState(false);
  const [showWelftStudio, setShowWelftStudio] = useState(false);
  const [studioMinomusInfoOpen, setStudioMinomusInfoOpen] = useState(false);

  // Persisted 8-style theme & ES/EN UI language
  const [styleId, setStyleId] = useState<StyleThemeId>(() =>
    readLocalString<StyleThemeId>(
      STYLE_STORAGE_KEY,
      WWBOOK_STYLES.map((s) => s.id),
      "dorado-fuego"
    )
  );
  const [uiLang, setUiLang] = useState<UiLang>(() =>
    readLocalString<UiLang>(LANG_STORAGE_KEY, ["es", "en"], "es")
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [region, setRegion] = useState<"México" | "Global" | "España" | "EE.UU.">("México");
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [activePdfModal, setActivePdfModal] = useState<{ title: string; url: string } | null>(null);

  // Search Omnibox State
  const [searchModeTab, setSearchModeTab] = useState<"all" | "images" | "muse">("all");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResponseData | null>(null);
  const [lastSearchedQuery, setLastSearchedQuery] = useState("");
  const [webSearchEngine, setWebSearchEngine] = useState<WebSearchEngine>(() =>
    readLocalString<WebSearchEngine>("sm_web_search_engine_v1", ["duckduckgo", "google"], "duckduckgo")
  );
  const [directActionNotice, setDirectActionNotice] = useState<{
    kind: "url" | "web";
    label: string;
    url: string;
    altUrl?: string;
    altEngine?: WebSearchEngine;
    query?: string;
  } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_web_search_engine_v1", webSearchEngine);
    } catch {
      // Ignore storage errors
    }
  }, [webSearchEngine]);

  // Quick Real AI Consultation Panel State (server-side /api/ai-mode)
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiChatInput, setAiChatInput] = useState("");
  const [aiChatMessages, setAiChatMessages] = useState<
    Array<{
      id: string;
      role: "user" | "model";
      content: string;
      sources?: Array<{ title: string; uri: string }>;
      timestamp: string;
    }>
  >([]);
  const [aiChatLoading, setAiChatLoading] = useState(false);
  const [aiChatError, setAiChatError] = useState<string | null>(null);
  const aiChatInputRef = useRef<HTMLInputElement | null>(null);

  // Public Web & External Server Explorer State
  const [webExploreResult, setWebExploreResult] = useState<WebExploreResult | null>(null);
  const [exploringWeb, setExploringWeb] = useState(false);
  const [webExploreError, setWebExploreError] = useState<string | null>(null);
  const [directUrlInput, setDirectUrlInput] = useState("https://sxcaner.company");

  // Voice Input State (always OFF by default; asks confirmation before browser prompt)
  const [listening, setListening] = useState(false);
  const [micConsentOpen, setMicConsentOpen] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const duoVideoRef = useRef<HTMLVideoElement | null>(null);
  const [duoAudioOn, setDuoAudioOn] = useState(false);
  const [duoPlaying, setDuoPlaying] = useState(true);
  const [duoVolume, setDuoVolume] = useState(0.7);

  useEffect(() => {
    const isCleanHome =
      activeHomeSection === null && !showMainSectionsHub && !showBotAirport && !showWelftStudio;
    if (!isCleanHome) return;
    const video = duoVideoRef.current;
    if (!video) return;

    // Never autoplay with sound: always start muted
    video.muted = true;
    video.volume = duoVolume;
    setDuoAudioOn(false);
    void video.play().then(
      () => setDuoPlaying(true),
      () => setDuoPlaying(false)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHomeSection, showMainSectionsHub, showBotAirport, showWelftStudio]);

  const handleTurnOnDuoAudio = () => {
    const video = duoVideoRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = duoVolume > 0 ? duoVolume : 0.7;
    if (duoVolume === 0) setDuoVolume(0.7);
    setDuoAudioOn(true);
    void video.play().then(
      () => setDuoPlaying(true),
      () => {
        // Ignore play rejection if browser blocks playback
      }
    );
  };

  const handleTurnOffDuoAudio = () => {
    const video = duoVideoRef.current;
    if (!video) return;
    video.muted = true;
    setDuoAudioOn(false);
  };

  const handleChangeDuoVolume = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setDuoVolume(clamped);
    const video = duoVideoRef.current;
    if (!video) return;
    video.volume = clamped;
    if (clamped === 0) {
      video.muted = true;
      setDuoAudioOn(false);
    } else if (!duoAudioOn) {
      video.muted = false;
      setDuoAudioOn(true);
      void video.play().catch(() => {});
    }
  };

  const handleToggleDuoPlay = () => {
    const video = duoVideoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().then(
        () => setDuoPlaying(true),
        () => setDuoPlaying(false)
      );
    } else {
      video.pause();
      setDuoPlaying(false);
    }
  };

  // Musa (Minomus✹) Engine State — ga-meta@muse.ai (henrybojorquez24@gmail.com)
  const [museMessages, setMuseMessages] = useState<MuseMessage[]>(() =>
    readLocal<MuseMessage[]>("sm_muse_start_messages", [
      {
        id: "muse_init_1",
        role: "model",
        content:
          "Soy Minomus✹ (Musa) operando en ga-meta@muse.ai para la cuenta henrybojorquez24@gmail.com, con mi memoria (MEMORY.md) y alma (SOUL.md) cargadas. Dime qué quieres buscar, revisar o construir en SXcnet y lo resolvemos directo.",
        timestamp: "Activo",
      },
    ])
  );
  const [museInput, setMuseInput] = useState("");
  const [museLoading, setMuseLoading] = useState(false);
  const [museError, setMuseError] = useState<string | null>(null);
  const [customMemoryNotes, setCustomMemoryNotes] = useState<string[]>(() =>
    readLocal<string[]>("sm_muse_custom_notes", [])
  );
  const [newMemoryNote, setNewMemoryNote] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(styleId));
    } catch {
      // Ignore quota
    }
  }, [styleId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, JSON.stringify(uiLang));
    } catch {
      // Ignore quota
    }
  }, [uiLang]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_muse_start_messages", JSON.stringify(museMessages.slice(-30)));
    } catch {
      // Ignore quota
    }
  }, [museMessages]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_muse_custom_notes", JSON.stringify(customMemoryNotes));
    } catch {
      // Ignore quota
    }
  }, [customMemoryNotes]);

  const theme = useMemo(
    () => WWBOOK_STYLES.find((s) => s.id === styleId) || WWBOOK_STYLES[0],
    [styleId]
  );

  const t = WWBOOK_I18N[uiLang];

  // Computed real counts directly from ECOSYSTEM_NODES data (no invented numbers)
  const onlineNodesCount = useMemo(() => ECOSYSTEM_NODES.filter((n) => Boolean(n.url)).length, []);
  const pendingNodesCount = useMemo(() => ECOSYSTEM_NODES.filter((n) => !n.url).length, []);

  const flagEmoji = useMemo(() => {
    if (region === "México") return "🇲🇽";
    if (region === "España") return "🇪🇸";
    if (region === "EE.UU.") return "🇺🇸";
    return "🌐";
  }, [region]);

  const openSection = (sectionId: HomeSectionId) => {
    setShowBotAirport(false);
    setShowWelftStudio(false);
    setShowMainSectionsHub(false);
    setActiveHomeSection(sectionId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const returnHome = () => {
    setShowBotAirport(false);
    setShowWelftStudio(false);
    setShowMainSectionsHub(false);
    setActiveHomeSection(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleUiLanguage = () => {
    setUiLang((prev) => (prev === "es" ? "en" : "es"));
  };

  const inspectPublicUrl = async (targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!clean) return;
    setDirectUrlInput(clean);
    setExploringWeb(true);
    setWebExploreError(null);
    try {
      const res = await fetch("/api/web-explore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo consultar el servidor público.");
      setWebExploreResult(data as WebExploreResult);
    } catch (err) {
      setWebExploreError(err instanceof Error ? err.message : "Error al conectar con el servidor público.");
    } finally {
      setExploringWeb(false);
    }
  };

  const sendToMuse = async (textInput: string) => {
    const trimmed = textInput.trim();
    if (!trimmed || museLoading) return;

    const userMsg: MuseMessage = {
      id: `mu_${Date.now()}_u`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...museMessages, userMsg];
    setMuseMessages(nextHistory);
    setMuseInput("");
    setMuseLoading(true);
    setMuseError(null);

    try {
      const res = await fetch("/api/muse/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          customMemoryNotes,
          language: uiLang === "en" ? "Inglés" : language,
          useSearch: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const rawErr = typeof data?.error === "string" ? data.error : "";
        throw new Error(formatShortAiError(rawErr, res.status, uiLang));
      }

      const modelMsg: MuseMessage = {
        id: `mu_${Date.now()}_m`,
        role: "model",
        content: String(data.reply || ""),
        sources: Array.isArray(data.sources) ? data.sources : [],
        latencyMs: typeof data.latencyMs === "number" ? data.latencyMs : undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMuseMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setMuseError(formatShortAiError(msg, undefined, uiLang));
    } finally {
      setMuseLoading(false);
    }
  };

  const executeGoogleSearch = async (rawQuery: string, tabOverride?: "all" | "images") => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    const targetTab = tabOverride || (searchModeTab === "images" ? "images" : "all");
    if (searchModeTab === "muse" && !tabOverride) {
      openSection("musa");
      await sendToMuse(trimmed);
      setQuery("");
      return;
    }

    setQuery(trimmed);
    setLastSearchedQuery(trimmed);
    setSearchError(null);
    setSearchResult(null);

    const classified = classifySearchInput(trimmed);
    if (classified.kind === "url") {
      // Open direct URL in a new tab without touching AI or backend endpoints
      openExternalInNewTab(classified.value);
      setDirectActionNotice({
        kind: "url",
        label: classified.value,
        url: classified.value,
      });
      return;
    }

    // Normal keyword search: open DuckDuckGo or Google directly without AI
    const primaryUrl = buildWebSearchUrl(classified.value, webSearchEngine, targetTab);
    const altEngine: WebSearchEngine = webSearchEngine === "duckduckgo" ? "google" : "duckduckgo";
    const altUrl = buildWebSearchUrl(classified.value, altEngine, targetTab);
    openExternalInNewTab(primaryUrl);
    setDirectActionNotice({
      kind: "web",
      label: classified.value,
      url: primaryUrl,
      altUrl,
      altEngine,
      query: classified.value,
    });
  };

  const sendToQuickAi = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || aiChatLoading) return;

    const userMessage = {
      id: `qai_${Date.now()}_u`,
      role: "user" as const,
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...aiChatMessages, userMessage];
    setAiChatMessages(nextMessages);
    setAiChatInput("");
    setAiChatLoading(true);
    setAiChatError(null);

    try {
      const res = await fetch("/api/ai-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          language: uiLang === "en" ? "Inglés" : "Español",
          mode: "assistant",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const rawErr = typeof data?.error === "string" ? data.error : "";
        setAiChatError(formatShortAiError(rawErr, res.status, uiLang));
        return;
      }

      const replyText = typeof data?.reply === "string" ? data.reply.trim() : "";
      if (!replyText) {
        setAiChatError(t.askAiUnavailableError);
        return;
      }

      setAiChatMessages((prev) => [
        ...prev,
        {
          id: `qai_${Date.now()}_m`,
          role: "model",
          content: replyText,
          sources: Array.isArray(data?.sources) ? data.sources : [],
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch {
      setAiChatError(t.askAiUnavailableError);
    } finally {
      setAiChatLoading(false);
    }
  };

  const handleOpenAskAi = () => {
    setShowMainSectionsHub(false);
    setActiveHomeSection(null);
    setAiChatOpen(true);
    setAiChatError(null);
    if (trimmedQuery) {
      void sendToQuickAi(trimmedQuery);
    } else {
      window.setTimeout(() => aiChatInputRef.current?.focus(), 60);
    }
  };

  const startVoiceRecognition = () => {
    setVoiceNote(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote(
        uiLang === "en"
          ? "Voice dictation is not available in this browser."
          : "El dictado por voz no está disponible en este navegador."
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = uiLang === "en" ? "en-US" : "es-MX";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setQuery(transcript);
        void executeGoogleSearch(transcript);
      }
      setListening(false);
    };

    recognition.onerror = () => {
      setVoiceNote(
        uiLang === "en"
          ? "Could not access microphone. Please check permissions."
          : "No se pudo escuchar el micrófono. Verifica los permisos."
      );
      setListening(false);
    };

    recognition.onend = () => setListening(false);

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

  // Unified Searchable Doors Registry across ALL 8 sections (one canonical entry per function)
  const allSearchableDoors = useMemo<SearchableDoor[]>(() => {
    const list: SearchableDoor[] = [];

    // a) Nodos del ecosistema
    for (const node of ECOSYSTEM_NODES) {
      list.push({
        id: `node-${node.name}`,
        name: node.name,
        sectionId: "nodes",
        sectionLabelEs: "Nodos del ecosistema",
        sectionLabelEn: "Ecosystem Nodes",
        tagEs: node.url ? "Externo" : "Pendiente",
        tagEn: node.url ? "External" : "Pending",
        keywords: `${node.name} ${node.descEs} ${node.descEn} ${node.url || "pendiente"} sistemobile blue`,
        url: node.url,
        pending: !node.url,
        onSelectInternal: !node.url ? () => openSection("nodes") : undefined,
      });
    }

    // b) Navegadores
    for (const browser of BROWSER_EXTERNAL_DOORS) {
      list.push({
        id: `browser-${browser.id}`,
        name: browser.name,
        sectionId: "browsers",
        sectionLabelEs: "Navegadores",
        sectionLabelEn: "Browsers",
        tagEs: browser.tagEs,
        tagEn: browser.tagEn,
        keywords: `${browser.name} ${browser.descEs} ${browser.descEn} ${browser.tagEs} ${browser.url}`,
        url: browser.url,
      });
    }
    list.push({
      id: "browser-incognito-sxwelft",
      name: "Incógnito SXwelft · SkanerAI WELFT",
      sectionId: "browsers",
      sectionLabelEs: "Navegadores",
      sectionLabelEn: "Browsers",
      tagEs: "Interno · Privado",
      tagEn: "Internal · Private",
      keywords: "incognito sxwelft welft skanerai browser studio privado demo interno visor",
      demo: true,
      onSelectInternal: () => {
        setActiveHomeSection("browsers");
        setShowWelftStudio(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    });

    // c) Studios (Studio Minomus canonical single entry: opens details, NEVER opens payment automatically)
    for (const studio of STUDIO_DOORS) {
      if (studio.id === "studio-minomus") {
        list.push({
          id: "studio-studio-minomus",
          name: "Studio Minomus ★",
          sectionId: "studios",
          sectionLabelEs: "Studios",
          sectionLabelEn: "Studios",
          tagEs: "Suscripción · Externo",
          tagEn: "Subscription · External",
          keywords: "studio minomus estudio suscripcion mercado pago mpago skaner sistemobile blue google informacion acceso",
          onSelectInternal: () => {
            openSection("studios");
            setStudioMinomusInfoOpen(true);
          },
        });
        continue;
      }
      list.push({
        id: `studio-${studio.id}`,
        name: studio.name,
        sectionId: "studios",
        sectionLabelEs: "Studios",
        sectionLabelEn: "Studios",
        tagEs: studio.tagEs,
        tagEn: studio.tagEn,
        keywords: `${studio.name} ${studio.descEs} ${studio.descEn} ${studio.tagEs} ${studio.secondaryTagEs || ""} estudio ${studio.url}`,
        url: studio.url,
      });
    }

    // d) Aeropuerto de bots
    list.push({
      id: `bot-${BOT_AIRPORT_DOOR.id}`,
      name: BOT_AIRPORT_DOOR.name,
      sectionId: "bots",
      sectionLabelEs: "Aeropuerto de bots",
      sectionLabelEn: "Bot Airport",
      tagEs: "Externo",
      tagEn: "External",
      keywords: "aeropuerto de bots sistemobile blue dc nube de datos sxcaner bot airport",
      url: BOT_AIRPORT_DOOR.url,
    });
    list.push({
      id: "bot-catalog-internal",
      name: "Catálogo de bots SXcaner",
      sectionId: "bots",
      sectionLabelEs: "Aeropuerto de bots",
      sectionLabelEn: "Bot Airport",
      tagEs: "Interno",
      tagEn: "Internal",
      keywords: "catalogo bots chatld sai herramientas demo real pendiente",
      onSelectInternal: () => {
        setActiveHomeSection("bots");
        setShowBotAirport(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    });

    // e) Billetera
    list.push({
      id: "wallet-scaner-demo",
      name: "👛 Billetera scaner (DEMO)",
      sectionId: "wallet",
      sectionLabelEs: "Billetera",
      sectionLabelEn: "Wallet",
      tagEs: "Interno · DEMO",
      tagEn: "Internal · DEMO",
      keywords: "billetera scaner demo wallet saldo estadisticas diarias",
      demo: true,
      onSelectInternal: () => openSection("wallet"),
    });
    list.push({
      id: "wallet-subscription",
      name: "Suscripción y Cuenta",
      sectionId: "wallet",
      sectionLabelEs: "Billetera",
      sectionLabelEn: "Wallet",
      tagEs: "Interno",
      tagEn: "Internal",
      keywords: "suscripcion cuenta msn notificaciones plan funciones",
      onSelectInternal: () => onOpenPlatformFunctions(),
    });

    // f) Herramientas (canonical single door per module: Modo IA, Lens, Seguridad, etc.)
    for (const tool of PLATFORM_TOOL_DOORS) {
      list.push({
        id: tool.id,
        name: uiLang === "en" ? tool.nameEn : tool.nameEs,
        sectionId: "tools",
        sectionLabelEs: "Herramientas",
        sectionLabelEn: "Tools",
        tagEs: tool.kindEs,
        tagEn: tool.kindEn,
        keywords: `${tool.nameEs} ${tool.nameEn} ${tool.descEs} ${tool.descEn} ${tool.kindEs} ${tool.kindEn} sistemobile blue`,
        onSelectInternal: () => onEnterPlatform(tool.navSection),
      });
    }
    list.push({
      id: "tool-web-explorer",
      name: "Acceso abierto a páginas externas / servidores públicos",
      sectionId: "tools",
      sectionLabelEs: "Herramientas",
      sectionLabelEn: "Tools",
      tagEs: "Interno",
      tagEn: "Internal",
      keywords: "acceso abierto servidores publicos consultar web wikipedia arxiv github proxy",
      onSelectInternal: () => openSection("tools"),
    });
    list.push({
      id: "tool-sxcaner-company-web",
      name: "sxcaner.company",
      sectionId: "tools",
      sectionLabelEs: "Herramientas",
      sectionLabelEn: "Tools",
      tagEs: "Externo",
      tagEn: "External",
      keywords: "sxcaner.company https://sxcaner.company web oficial",
      url: "https://sxcaner.company",
    });
    list.push({
      id: "tool-trending",
      name: "Tendencias de búsquedas",
      sectionId: "tools",
      sectionLabelEs: "Herramientas",
      sectionLabelEn: "Tools",
      tagEs: "Interno",
      tagEn: "Internal",
      keywords: "tendencias busquedas trending",
      onSelectInternal: () => openSection("tools"),
    });

    // g) Musa / Minomus
    list.push({
      id: "musa-panel",
      name: "Musa / Minomus✹ (ga-meta@muse.ai)",
      sectionId: "musa",
      sectionLabelEs: "Musa / Minomus",
      sectionLabelEn: "Musa / Minomus",
      tagEs: "Interno · IA",
      tagEn: "Internal · AI",
      keywords: "musa minomus memoria pdf alma pdf chat nota rapida ga-meta nube privada ia",
      onSelectInternal: () => openSection("musa"),
    });

    // h) Ajustes
    list.push({
      id: "settings-panel",
      name: uiLang === "en" ? "Styles, Language ES/EN, Theme & Privacy" : "Estilos, Idioma ES/EN, Tema y Privacidad",
      sectionId: "settings",
      sectionLabelEs: "Ajustes",
      sectionLabelEn: "Settings",
      tagEs: "Interno",
      tagEn: "Internal",
      keywords: "ajustes settings estilos themes idioma es en oscuro mexico configuracion privacidad sistemobile blue",
      onSelectInternal: () => openSection("settings"),
    });

    return list;
  }, [onEnterPlatform, onOpenPlatformFunctions, uiLang]);

  const liveSearchMatches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return allSearchableDoors.filter((door) =>
      matchesDoorQuery(
        `${door.name} ${door.sectionLabelEs} ${door.sectionLabelEn} ${door.tagEs} ${door.tagEn} ${door.keywords}`,
        q
      )
    );
  }, [allSearchableDoors, query]);

  const trimmedQuery = query.trim();
  const duckDuckGoHref = trimmedQuery
    ? `https://duckduckgo.com/?q=${encodeURIComponent(trimmedQuery)}`
    : "https://duckduckgo.com/";
  const googleHref = trimmedQuery
    ? `https://www.google.com/search?q=${encodeURIComponent(trimmedQuery)}`
    : "https://www.google.com/";

  const getSectionDoorBadge = (id: HomeSectionId): string => {
    switch (id) {
      case "nodes":
        return `${onlineNodesCount} ${t.onlineLabel} · ${pendingNodesCount} ${
          uiLang === "es" ? "pendiente" : "pending"
        }`;
      case "browsers":
        return `3 ${t.doorsCountMany}`;
      case "studios":
        return `${STUDIO_DOORS.length} ${t.doorsCountMany}`;
      case "bots":
        return `1 ${t.doorsCountOne}`;
      case "wallet":
        return "DEMO";
      case "tools":
        return `${PLATFORM_TOOL_DOORS.length} ${uiLang === "es" ? "módulos + Web" : "modules + Web"}`;
      case "musa":
        return "ga-meta@muse.ai";
      case "settings":
        return `${WWBOOK_STYLES.length} ${uiLang === "es" ? "estilos" : "styles"} · ES/EN`;
    }
  };

  return (
    <div className={`relative min-h-screen flex flex-col overflow-x-hidden transition-colors duration-200 ${theme.rootBgClass}`}>
      {/* Dynamic Style Backdrop (Existing image + layered background video visible behind navigation bar) */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden">
        <img
          src={START_HERO_IMAGE}
          alt=""
          aria-hidden="true"
          className={`w-full h-full object-cover object-center scale-105 blur-[2px] transition-all duration-300 ${theme.backdropImageOpacityClass}`}
        />
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-45 mix-blend-screen"
        >
          <source src="/assets/aistudio/ambient_bg.webm" type="video/webm" />
          <source src="/assets/aistudio/ambient_bg.mp4" type="video/mp4" />
        </video>
        <div className={`absolute inset-0 opacity-75 transition-colors duration-300 ${theme.backdropOverlayClass}`} />
      </div>

      {/* Hamburger Slide-Out Menu Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menú Sistemobile">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside
            className={`relative z-10 w-80 max-w-[85vw] h-full border-r p-5 flex flex-col justify-between overflow-y-auto ${theme.drawerBgClass}`}
          >
            <div className="space-y-5">
              <div className={`flex items-center justify-between border-b pb-3 ${theme.borderClass}`}>
                <div>
                  <p className={`text-base font-bold ${theme.textPrimaryClass}`}>Sistemobile Blue</p>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>Ecosistema SXcaner</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center ${theme.borderClass} ${theme.textPrimaryClass}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEnterPlatform("buscar");
                }}
                className={`w-full min-h-[44px] px-4 rounded-xl font-bold text-xs flex items-center justify-between ${theme.primaryButtonClass}`}
              >
                <span>{uiLang === "en" ? "Enter Full Platform" : "Acceder a la Plataforma Completa"}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              {/* 8 Sections Navigation in Drawer */}
              <div className="space-y-1">
                <p className={`text-[11px] font-semibold px-2 ${theme.textAccentClass}`}>
                  {t.sectionsHeading}
                </p>
                {SECTION_CARDS_META.map((sec) => {
                  const Icon = SECTION_ICONS[sec.id];
                  const active = activeHomeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openSection(sec.id);
                      }}
                      className={`w-full min-h-[42px] px-3 rounded-xl text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                        active ? theme.sectionTileAccentClass : `${theme.textPrimaryClass} hover:opacity-80`
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{uiLang === "en" ? sec.titleEn : sec.titleEs}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </button>
                  );
                })}
              </div>

              {/* System Utilities */}
              <div className={`space-y-1.5 pt-2 border-t ${theme.borderClass}`}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenPlatformFunctions();
                  }}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-xs font-medium flex items-center gap-2.5 ${theme.textPrimaryClass}`}
                >
                  <LayoutGrid className={`w-4 h-4 ${theme.textAccentClass}`} />
                  <span>{t.functionsDiag}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenTabsDrawer();
                  }}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-xs font-medium flex items-center justify-between ${theme.textPrimaryClass}`}
                >
                  <span>{t.tabsSync}</span>
                  <span className={`font-mono tabular-nums ${theme.textAccentClass}`}>{tabsCount}</span>
                </button>
              </div>
            </div>

            <div className={`pt-4 border-t text-[11px] space-y-1 ${theme.borderClass} ${theme.textSecondaryClass}`}>
              <p className={`font-semibold ${theme.textAccentClass}`}>Musa · ga-meta@muse.ai</p>
              <p>henrybojorquez24@gmail.com</p>
            </div>
          </aside>
        </div>
      )}

      {/* Clean Top Bar: Hamburger + Brand on Left, 🌐 ES/EN + Acceder INC & Secciones principales on Right */}
      <header
        className={`relative z-30 border-b backdrop-blur-md transition-colors ${theme.borderClass} ${
          theme.isLight ? "bg-white/70" : "bg-slate-950/60"
        }`}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-4 md:px-6 min-h-14 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú principal"
              className={`min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${theme.textAccentClass}`}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={returnHome}
              className={`font-display text-lg sm:text-xl md:text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 ${theme.logoTextClass}`}
            >
              Sistemobile Blue
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleUiLanguage}
              aria-label="Cambiar idioma ES/EN"
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${theme.secondaryButtonClass}`}
            >
              <span>🌐</span>
              <span>{uiLang === "es" ? "ES / EN" : "EN / ES"}</span>
            </button>
            <button
              type="button"
              onClick={() => onEnterPlatform("buscar")}
              className="relative overflow-hidden min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#071a4a] border border-sky-400/80 text-white text-xs md:text-sm font-bold shadow-[0_0_16px_rgba(56,189,248,0.68),0_0_28px_rgba(37,99,235,0.45)] hover:bg-[#0b2566] hover:shadow-[0_0_22px_rgba(56,189,248,0.92)] transition-all whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 overflow-hidden"
              >
                <span className="absolute top-0.5 left-1.5 text-[8px] text-sky-200/90 drop-shadow-[0_0_4px_#7dd3fc]">★</span>
                <span className="absolute bottom-0.5 left-5 text-[7px] text-white/85 drop-shadow-[0_0_4px_#ffffff]">✦</span>
                <span className="absolute top-1 left-1/2 text-[7px] text-sky-300/85">✧</span>
                <span className="absolute bottom-0.5 right-4 text-[8px] text-white/90 drop-shadow-[0_0_4px_#bae6fd]">★</span>
                <span className="absolute top-0.5 right-1.5 text-[7px] text-sky-200/90">✦</span>
              </span>
              <span className="relative z-10 drop-shadow-[0_0_6px_rgba(255,255,255,0.55)]">
                {t.openPlatform}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowBotAirport(false);
                setShowWelftStudio(false);
                setActiveHomeSection(null);
                setShowMainSectionsHub((prev) => !prev);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              aria-expanded={showMainSectionsHub}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                showMainSectionsHub
                  ? theme.primaryButtonClass
                  : theme.secondaryButtonClass
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>{t.sectionsHeading}</span>
            </button>
          </div>
        </div>

        {/* Always-visible Breadcrumb bar */}
        <div
          aria-label="Ruta de navegación"
          className={`border-t px-3 sm:px-4 md:px-6 py-1.5 ${theme.borderClass} ${
            theme.isLight ? "bg-white/60" : "bg-slate-950/75"
          }`}
        >
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
            <p className={`font-medium truncate ${theme.textSecondaryClass}`}>
              <span className="opacity-80">{uiLang === "en" ? "You are here: " : "Estás en: "}</span>
              <button type="button" onClick={returnHome} className={`hover:underline font-semibold ${theme.textPrimaryClass}`}>
                {uiLang === "en" ? "Home" : "Inicio"}
              </button>
              <span className="mx-1.5 opacity-60">&gt;</span>
              <button type="button" onClick={returnHome} className={`hover:underline font-semibold ${theme.textAccentClass}`}>
                Sistemobile Blue
              </button>
              {(showWelftStudio || showBotAirport || showMainSectionsHub || activeHomeSection) && (
                <>
                  <span className="mx-1.5 opacity-60">&gt;</span>
                  <span className={`font-semibold ${theme.textPrimaryClass}`}>
                    {showWelftStudio
                      ? "Incógnito SXwelft"
                      : showBotAirport
                        ? uiLang === "en"
                          ? "Bot Catalog"
                          : "Catálogo de bots"
                        : showMainSectionsHub
                          ? t.sectionsHeading
                          : uiLang === "en"
                            ? SECTION_CARDS_META.find((s) => s.id === activeHomeSection)?.titleEn
                            : SECTION_CARDS_META.find((s) => s.id === activeHomeSection)?.titleEs}
                  </span>
                </>
              )}
            </p>
            {(showWelftStudio || showBotAirport || showMainSectionsHub || activeHomeSection) && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (showWelftStudio) {
                      setShowWelftStudio(false);
                    } else if (showBotAirport) {
                      setShowBotAirport(false);
                    } else if (showMainSectionsHub) {
                      setShowMainSectionsHub(false);
                    } else {
                      returnHome();
                    }
                  }}
                  className={`font-semibold hover:underline flex items-center gap-1 ${theme.textAccentClass}`}
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>{uiLang === "en" ? "Back" : "Atrás"}</span>
                </button>
                <button
                  type="button"
                  onClick={returnHome}
                  className={`font-semibold hover:underline ${theme.textPrimaryClass}`}
                >
                  {uiLang === "en" ? "Home" : "Inicio"}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 ${
          activeHomeSection === null && !showMainSectionsHub && !showBotAirport && !showWelftStudio
            ? "pt-0 pb-6 md:pb-10"
            : "py-6 md:py-10 space-y-6"
        }`}
      >
        {showBotAirport ? (
          /* Internal Catalog View for Aeropuerto de bots SXcaner */
          <div className="space-y-8 animate-fadeIn">
            <div className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 ${theme.borderClass}`}>
              <div>
                <p className={`text-xs font-semibold ${theme.textAccentClass}`}>
                  SXcaner Company · Centro de Inteligencia
                </p>
                <h1 className={`text-2xl md:text-3xl font-extrabold flex items-center gap-2.5 ${theme.textPrimaryClass}`}>
                  <span>✈️</span> Aeropuerto de bots SXcaner
                </h1>
                <p className={`text-xs mt-1 ${theme.textSecondaryClass}`}>
                  {uiLang === "en"
                    ? "Control hub for autonomous agents, free AI assistants, attachable tools, and ecosystem nodes."
                    : "Central de control de agentes autónomos, asistentes de IA gratuitos, herramientas conectadas y enlaces del ecosistema."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBotAirport(false)}
                className={`min-h-[44px] px-5 rounded-2xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 ${theme.primaryButtonClass}`}
              >
                {t.backHome}
              </button>
            </div>

            {/* ChaTLD SAI & Published Nodes Reference inside Bot Airport Catalog */}
            <section className={`rounded-3xl border p-5 md:p-6 space-y-4 ${theme.cardClass}`}>
              <h2 className={`text-base md:text-lg font-bold ${theme.textAccentClass}`}>
                {uiLang === "en" ? "Bot Ecosystem Status" : "Estado de Nodos del Aeropuerto"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    name: "ChaTLD SAI",
                    desc: "Asistente de chat con TLD especializado",
                    url: null as string | null,
                    status: "Demo / pendiente de publicar",
                    isReal: false,
                  },
                  {
                    name: "WWsmobile",
                    desc: "Compañero web móvil optimizado",
                    url: "https://wwsmobile.ai.studio",
                    status: "Publicada y Real",
                    isReal: true,
                  },
                  {
                    name: "MSN correo digital",
                    desc: "Centro de notificaciones y correo IA",
                    url: "https://msn-digital.ai.studio",
                    status: "Publicada y Real",
                    isReal: true,
                  },
                  {
                    name: "SXcore AI SDK",
                    desc: "SDK y motor géminis de desarrollo",
                    url: "https://scanrgeminymetastudio-269350978225.us-east1.run.app/",
                    status: "Publicada y Real",
                    isReal: true,
                  },
                ].map((node) => (
                  <div
                    key={node.name}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${theme.subCardClass}`}
                  >
                    <div className="space-y-1.5">
                      <p className={`text-[11px] font-mono ${node.isReal ? "text-emerald-400" : theme.textAccentClass}`}>
                        {node.status}
                      </p>
                      <h3 className={`text-sm font-bold ${theme.textPrimaryClass}`}>{node.name}</h3>
                      <p className={`text-xs ${theme.textSecondaryClass}`}>{node.desc}</p>
                    </div>
                    {node.url ? (
                      <a
                        href={node.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${theme.primaryButtonClass}`}
                      >
                        <span>{t.openLink}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <div
                        className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center ${theme.borderClass} ${theme.textSecondaryClass}`}
                      >
                        Demo / pendiente de publicar
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Catálogo de bots */}
            <section className="space-y-4">
              <h2 className={`text-lg md:text-xl font-bold ${theme.textAccentClass}`}>
                1. Catálogo de Bots SXcaner
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    title: "Bot de Atención y Soporte IA",
                    category: "Atención y Soporte",
                    desc: "Asistente inteligente equipado con memoria neuronal (MEMORY.md) y alma (SOUL.md) para soporte 24/7.",
                    status: "Real (Funcional en Sistemobile)",
                    pricing: "Cotización según proyecto",
                    tools: ["Correo digital", "Base de conocimientos", "Alertas push"],
                  },
                  {
                    title: "Bot de Correo Digital Inteligente",
                    category: "Correo y Notificaciones",
                    desc: "Gestión autónoma de bandejas de entrada en MSN correo digital, filtrado y alertas de seguridad.",
                    status: "Real (Integrado en MSN correo digital)",
                    pricing: "Cotización según proyecto",
                    tools: ["Sincronización IMAP/SMTP", "Filtros de IA", "Push FCM"],
                  },
                  {
                    title: "Bot de Escaneo y Documentación OCR",
                    category: "Escaneo y Documentos",
                    desc: "Extracción automática de texto en imágenes con Google Lens y lectura en ArXivIt.",
                    status: "Real (Operativo en Sistemobile Lens)",
                    pricing: "Cotización según proyecto",
                    tools: ["Google Lens OCR", "Visor PDF", "Almacenamiento local"],
                  },
                  {
                    title: "Bot de Automatización y Agente AI OS",
                    category: "Automatización y Control",
                    desc: "Ejecución de comandos, gestión de pestañas, notas y preferencias del sistema móvil.",
                    status: "Real (Integrado en Sistemobile)",
                    pricing: "Cotización según proyecto",
                    tools: ["Agente AI OS", "Gestor de tareas", "Terminal web"],
                  },
                  {
                    title: "Bot de Ventas y Conversión Web",
                    category: "Ventas y Leads",
                    desc: "Calificación automatizada de prospectos y recomendación de productos en línea.",
                    status: "Demo / En pruebas",
                    pricing: "Cotización según proyecto",
                    tools: ["CRM Web", "Catálogos dinámicos"],
                  },
                  {
                    title: "ChaTLD SAI Assistant",
                    category: "Asistente Especializado",
                    desc: "Bot conversacional especializado en dominios TLD y conexiones neuronales.",
                    status: "Demo / pendiente de publicar",
                    pricing: "Cotización según proyecto",
                    tools: ["Conexión TLD", "SDK de desarrollo"],
                  },
                ].map((bot) => (
                  <div
                    key={bot.title}
                    className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 ${theme.cardClass}`}
                  >
                    <div className="space-y-2.5">
                      <p className={`text-[11px] font-mono ${theme.textAccentClass}`}>
                        {bot.category} · {bot.status}
                      </p>
                      <h3 className={`text-base font-bold ${theme.textPrimaryClass}`}>{bot.title}</h3>
                      <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>{bot.desc}</p>
                      <p className={`text-[11px] pt-2 border-t ${theme.borderClass} ${theme.textSecondaryClass}`}>
                        {bot.tools.join(" · ")}
                      </p>
                    </div>
                    <div
                      className={`pt-3 border-t flex items-center justify-between text-xs font-bold ${theme.borderClass} ${theme.textAccentClass}`}
                    >
                      <span className="font-mono">{bot.pricing}</span>
                      <span>SXcaner Core</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Herramientas anexables */}
            <section className="space-y-4">
              <h2 className={`text-lg md:text-xl font-bold ${theme.textAccentClass}`}>
                2. Herramientas Anexables al Ecosistema
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    name: "Correo Digital (MSN Correo)",
                    desc: "Envío y recepción de correspondencia y alertas de seguridad por correo digital.",
                    status: "Real (Integrado en MSN correo digital)",
                  },
                  {
                    name: "Mensajería y Alertas Push (FCM)",
                    desc: "Notificaciones instantáneas en navegador web y dispositivos móviles Android.",
                    status: "Real (Operativo)",
                  },
                  {
                    name: "Gestión de Documentos y Lector PDF",
                    desc: "Análisis inteligente de archivos, preprints científicos de ArXiv y extracción de texto.",
                    status: "Real (Operativo)",
                  },
                  {
                    name: "Datos y Memoria Neuronal (Firestore)",
                    desc: "Persistencia segura de historiales de chat y configuraciones en la nube.",
                    status: "Real (Operativo)",
                  },
                  {
                    name: "Automatizaciones y Workflows Web",
                    desc: "Conexión con endpoints HTTP y motores de inferencia gratuitos.",
                    status: "Real (Operativo)",
                  },
                  {
                    name: "SDK de Desarrollo (SXcore AI SDK)",
                    desc: "Librerías y endpoints para integrar modelos gratuitos en aplicaciones externas.",
                    status: "Real (Publicado)",
                  },
                ].map((tool) => (
                  <div
                    key={tool.name}
                    className={`rounded-3xl border p-5 space-y-2.5 flex flex-col justify-between ${theme.cardClass}`}
                  >
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono text-emerald-400">{tool.status}</p>
                      <h3 className={`text-sm font-bold ${theme.textPrimaryClass}`}>{tool.name}</h3>
                      <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>{tool.desc}</p>
                    </div>
                    <div
                      className={`pt-3 border-t flex items-center justify-between text-xs font-bold ${theme.borderClass} ${theme.textAccentClass}`}
                    >
                      <span className="font-mono">Cotización según proyecto</span>
                      <span>SXcaner</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : showWelftStudio ? (
          /* Internal SkanerAI Incógnito WELFT Browser Studio */
          <WelftIncognitoStudioView
            onBack={() => {
              setShowWelftStudio(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            defaultLanguage={uiLang === "en" ? "Inglés" : language}
          />
        ) : activeHomeSection === null && showMainSectionsHub ? (
          /* ==================== SECCIONES PRINCIPALES & REDIRECTED BUTTONS VIEW ==================== */
          <div className="space-y-6 py-2 animate-fadeIn">
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${theme.borderClass}`}>
              <button
                type="button"
                onClick={() => setShowMainSectionsHub(false)}
                className={`min-h-[42px] px-4 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition-all ${theme.primaryButtonClass}`}
              >
                <span>{t.backHome}</span>
              </button>
              <div className="text-right">
                <h2 className={`text-base md:text-lg font-bold ${theme.textPrimaryClass}`}>{t.sectionsHeading}</h2>
                <p className={`text-xs ${theme.textSecondaryClass}`}>{t.sectionsSubheading}</p>
              </div>
            </div>

            {/* Direct Web Search Actions (AI Mode stays canonical inside Herramientas) */}
            <section className={`rounded-2xl border p-4 space-y-3 ${theme.cardClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`text-xs font-bold ${theme.textAccentClass}`}>
                  {uiLang === "en" ? "Direct Web Search (no AI)" : "Búsqueda web directa (sin IA)"}
                </p>
                <p className={`text-[11px] ${theme.textSecondaryClass}`}>
                  {uiLang === "en"
                    ? "AI Mode is separate inside Tools."
                    : "El Modo IA vive aparte en Herramientas."}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={duckDuckGoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${theme.secondaryButtonClass}`}
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.searchDuckDuckGo}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                </a>
                <a
                  href={googleHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${theme.secondaryButtonClass}`}
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.searchGoogle}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                </a>
              </div>
            </section>

            {/* 8 Main Section Cards */}
            <section className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                {SECTION_CARDS_META.map((sec) => {
                  const Icon = SECTION_ICONS[sec.id];
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => openSection(sec.id)}
                      className={`group rounded-2xl border p-4 md:p-5 text-left flex flex-col justify-between gap-4 min-h-[136px] transition-all active:scale-[0.99] ${theme.cardInteractiveClass}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${theme.sectionTileAccentClass}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all ${theme.textAccentClass}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <h3 className={`text-sm md:text-base font-bold leading-snug ${theme.textPrimaryClass}`}>
                          {uiLang === "en" ? sec.titleEn : sec.titleEs}
                        </h3>
                        <p className={`text-[11px] font-mono tabular-nums truncate ${theme.textSecondaryClass}`}>
                          {getSectionDoorBadge(sec.id)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        ) : activeHomeSection === null ? (
          /* ==================== 1) CLEAN HOME SCREEN ==================== */
          <div className="flex flex-col items-center">
            {/* Hero Video replacing square S logo — starts muted with play/pause, audio ON/OFF & volume controls */}
            <div className="relative w-full max-w-[300px] sm:max-w-[360px] md:max-w-[400px] h-[260px] sm:h-[320px] md:h-[360px] overflow-hidden bg-black flex items-center justify-center shadow-2xl">
              <video
                ref={duoVideoRef}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-label="Video principal Sistemobile Blue"
                className="absolute inset-0 w-full h-full object-cover object-center"
              >
                <source src={DUO_HERO_VIDEO_SRC} type="video/mp4" />
              </video>

              {/* Strengthened dark gradient backdrop for clear contrast over video */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/85 pointer-events-none"
              />

              {/* Transparent neon sticker cutout logo — NO black box */}
              <h1 className="relative z-10 w-full px-3 flex flex-col items-center justify-center select-none pb-8">
                <img
                  src="/assets/aistudio/sistemobile_blue_sticker.webp"
                  alt="Sistemobile Blue"
                  className="w-full max-w-[285px] sm:max-w-[340px] md:max-w-[375px] h-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.9)] drop-shadow-[0_0_14px_rgba(74,222,128,0.65)] pointer-events-none"
                />
              </h1>

              {/* Always-visible Video Audio & Volume Controls above search bar */}
              <div className="absolute bottom-2 left-0 right-0 z-20 flex flex-wrap items-center justify-center gap-1.5 px-2">
                <button
                  type="button"
                  onClick={handleToggleDuoPlay}
                  aria-label={duoPlaying ? "Pausar video" : "Reproducir video"}
                  className="min-h-[30px] px-2.5 py-1 rounded-xl border border-white/30 bg-slate-950/85 text-white text-[11px] font-semibold hover:bg-slate-900 backdrop-blur-md whitespace-nowrap"
                >
                  {duoPlaying ? "Pausar" : "Reproducir"}
                </button>
                <button
                  type="button"
                  onClick={handleTurnOnDuoAudio}
                  aria-pressed={duoAudioOn}
                  className={`min-h-[30px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap backdrop-blur-md ${
                    duoAudioOn
                      ? "border-emerald-400 bg-emerald-500 text-slate-950 shadow-sm"
                      : "border-white/30 bg-slate-950/85 text-white hover:bg-slate-900"
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Encender</span>
                </button>
                <button
                  type="button"
                  onClick={handleTurnOffDuoAudio}
                  aria-pressed={!duoAudioOn}
                  className={`min-h-[30px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap backdrop-blur-md ${
                    !duoAudioOn
                      ? "border-rose-400 bg-rose-600 text-white shadow-sm"
                      : "border-white/30 bg-slate-950/85 text-white hover:bg-slate-900"
                  }`}
                >
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                  <span>Apagar</span>
                </button>
                <label className="flex items-center gap-1 px-2 py-1 rounded-xl border border-white/25 bg-slate-950/85 backdrop-blur-md text-[10px] text-white/90">
                  <span className="sr-only">Volumen</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={duoAudioOn ? duoVolume : 0}
                    onChange={(e) => handleChangeDuoVolume(Number(e.target.value))}
                    aria-label="Volumen del video"
                    className="w-16 accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* 2) CENTRAL SEARCH BOX (flush touching the bottom edge of the hero video) */}
            <section className="w-full max-w-2xl space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void executeGoogleSearch(query);
                }}
                className="space-y-3"
              >
                <div
                  className={`flex items-center gap-2 p-1.5 pl-4 rounded-2xl border transition-all ${theme.inputWrapperClass}`}
                >
                  <Search className={`w-5 h-5 shrink-0 ${theme.textAccentClass}`} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className={`flex-1 min-w-0 bg-transparent text-sm md:text-base focus:outline-none min-h-[44px] ${theme.inputTextClass}`}
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSearchResult(null);
                      }}
                      aria-label="Limpiar búsqueda"
                      className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center ${theme.textSecondaryClass}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleVoiceSearch}
                    aria-label={t.voiceLabel}
                    title={t.voiceLabel}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                      listening ? "bg-rose-600 text-white" : `${theme.textAccentClass} hover:opacity-80`
                    }`}
                  >
                    {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterPlatform("lens")}
                    aria-label={t.lensLabel}
                    title={t.lensLabel}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${theme.textAccentClass} hover:opacity-80`}
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    disabled={searching || museLoading || !trimmedQuery}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-bold disabled:opacity-50 transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${theme.primaryButtonClass}`}
                  >
                    {(searching || museLoading) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{t.searchAiBtn}</span>
                  </button>
                </div>
                {micConsentOpen && !listening && (
                  <div className={`rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${theme.cardClass}`}>
                    <p className={`leading-relaxed max-w-xl ${theme.textPrimaryClass}`}>
                      {uiLang === "en"
                        ? "Allow microphone access? It is used only to dictate your search now and stays off otherwise."
                        : "¿Permitir acceso al micrófono? Se usará únicamente para dictar tu búsqueda ahora; permanece apagado el resto del tiempo."}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setMicConsentOpen(false)}
                        className="min-h-[34px] px-3 rounded-xl border border-slate-500/40 font-semibold hover:opacity-80"
                      >
                        {uiLang === "en" ? "Cancel" : "Cancelar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMicConsentOpen(false);
                          startVoiceRecognition();
                        }}
                        className={`min-h-[34px] px-3 rounded-xl font-bold ${theme.primaryButtonClass}`}
                      >
                        {uiLang === "en" ? "Allow mic" : "Permitir voz"}
                      </button>
                    </div>
                  </div>
                )}
                {voiceNote && <p className={`text-xs px-1 ${theme.textAccentClass}`}>{voiceNote}</p>}
              </form>

              {/* Direct URL or Web Search confirmation (no AI required) */}
              {directActionNotice && (
                <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2.5 ${theme.cardClass}`}>
                  <div className="min-w-0 space-y-0.5">
                    <p className={`text-[11px] font-bold ${theme.textAccentClass}`}>
                      {directActionNotice.kind === "url"
                        ? uiLang === "en"
                          ? "Direct address (new tab)"
                          : "Dirección directa (pestaña nueva)"
                        : `${
                            webSearchEngine === "google" ? "Google" : "DuckDuckGo"
                          } · ${uiLang === "en" ? "Web search (no AI)" : "Búsqueda web (sin IA)"}`}
                    </p>
                    <p className={`text-xs truncate font-mono ${theme.textPrimaryClass}`}>{directActionNotice.label}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <a
                      href={directActionNotice.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 ${theme.primaryButtonClass}`}
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {directActionNotice.kind === "url"
                          ? uiLang === "en"
                            ? "Open site"
                            : "Abrir sitio"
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
                        onClick={() => setWebSearchEngine(directActionNotice.altEngine!)}
                        className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${theme.secondaryButtonClass}`}
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>{directActionNotice.altEngine === "google" ? "Google" : "DuckDuckGo"}</span>
                      </a>
                    )}
                    {directActionNotice.kind === "web" && directActionNotice.query && (
                      <button
                        type="button"
                        onClick={handleOpenAskAi}
                        className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${theme.secondaryButtonClass}`}
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>{uiLang === "en" ? "AI Mode" : "Modo IA"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDirectActionNotice(null)}
                      aria-label={uiLang === "en" ? "Close" : "Cerrar"}
                      className={`min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center ${theme.borderClass} ${theme.textPrimaryClass}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Commercial Video (Video 1 with full audio) right below the browser bar */}
              <CommercialVideoCard compact />

              {/* Inline Real AI Consultation Panel (/api/ai-mode) */}
              {aiChatOpen && (
                <div
                  role="region"
                  aria-label={t.askAiTitle}
                  className={`rounded-2xl border p-4 md:p-5 space-y-4 shadow-lg ${theme.cardClass}`}
                >
                  <div className={`flex items-start justify-between gap-3 border-b pb-3 ${theme.borderClass}`}>
                    <div className="space-y-0.5 min-w-0">
                      <h2 className={`text-sm md:text-base font-bold flex items-center gap-2 ${theme.textPrimaryClass}`}>
                        <Sparkles className={`w-4 h-4 shrink-0 ${theme.textAccentClass}`} />
                        <span className="truncate">{t.askAiTitle}</span>
                      </h2>
                      <p className={`text-xs ${theme.textSecondaryClass}`}>{t.askAiSubtitle}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {aiChatMessages.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAiChatMessages([]);
                            setAiChatError(null);
                          }}
                          className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-semibold ${theme.secondaryButtonClass}`}
                        >
                          {t.askAiClear}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAiChatOpen(false)}
                        aria-label={t.askAiClose}
                        className={`min-h-[36px] min-w-[36px] rounded-lg border flex items-center justify-center ${theme.borderClass} ${theme.textPrimaryClass}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Conversation Area */}
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {aiChatMessages.length === 0 && !aiChatLoading && !aiChatError && (
                      <p className={`text-xs py-2 ${theme.textSecondaryClass}`}>{t.askAiEmptyNotice}</p>
                    )}
                    {aiChatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-2xl p-3.5 space-y-1.5 text-xs md:text-sm ${
                          msg.role === "user"
                            ? `${theme.primaryButtonClass} font-medium ml-8`
                            : `border ${theme.subCardClass} ${theme.textPrimaryClass} mr-4`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] opacity-75 font-mono tabular-nums">
                          <span>{msg.role === "user" ? (uiLang === "en" ? "You" : "Tú") : "IA · Sistemobile"}</span>
                          <span>{msg.timestamp}</span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        {msg.sources && msg.sources.length > 0 && (
                          <div className={`pt-1.5 border-t flex flex-wrap gap-2 ${theme.borderClass}`}>
                            {msg.sources.slice(0, 4).map((src) => (
                              <a
                                key={src.uri}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`text-[11px] hover:underline flex items-center gap-1 ${theme.textAccentClass}`}
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[180px]">{src.title}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    {aiChatLoading && (
                      <div className={`rounded-2xl border p-3.5 flex items-center gap-2 text-xs ${theme.subCardClass} ${theme.textSecondaryClass}`}>
                        <Loader2 className={`w-4 h-4 animate-spin ${theme.textAccentClass}`} />
                        <span>{uiLang === "en" ? "Consulting server AI..." : "Consultando con la IA del servidor..."}</span>
                      </div>
                    )}
                  </div>

                  {/* Honest error banner with fallback door to Scaner muse AI */}
                  {aiChatError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3.5 text-xs text-rose-100 space-y-2">
                      <p className="leading-relaxed">{aiChatError}</p>
                      <a
                        href="https://scaner-muse-ai.ai.studio"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-bold underline text-rose-200 hover:text-white"
                      >
                        <span>Scaner muse AI (https://scaner-muse-ai.ai.studio)</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {/* Chat Composer */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendToQuickAi(aiChatInput);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      ref={aiChatInputRef}
                      type="text"
                      value={aiChatInput}
                      onChange={(e) => setAiChatInput(e.target.value)}
                      placeholder={t.askAiPlaceholder}
                      className={`flex-1 min-h-[44px] px-3.5 rounded-xl border text-xs md:text-sm focus:outline-none ${theme.inputWrapperClass} ${theme.inputTextClass}`}
                    />
                    <button
                      type="submit"
                      disabled={aiChatLoading || !aiChatInput.trim()}
                      className={`min-h-[44px] px-4 rounded-xl text-xs font-bold disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${theme.primaryButtonClass}`}
                    >
                      {aiChatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>{t.askAiSend}</span>
                    </button>
                  </form>

                  <p className={`text-[11px] flex flex-wrap items-center gap-1 ${theme.textSecondaryClass}`}>
                    <span>{t.askAiFallbackNote}</span>
                    <a
                      href="https://scaner-muse-ai.ai.studio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-semibold underline inline-flex items-center gap-1 ${theme.textAccentClass}`}
                    >
                      <span>Scaner muse AI</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </p>
                </div>
              )}

              {/* Live Filtered Ecosystem Doors Results */}
              {trimmedQuery.length > 0 && (
                <div className={`rounded-2xl border p-4 space-y-2.5 ${theme.cardClass}`}>
                  <div className="flex items-center justify-between">
                    <p className={`text-xs font-bold ${theme.textAccentClass}`}>
                      {t.liveMatchesTitle} ({liveSearchMatches.length})
                    </p>
                  </div>

                  {liveSearchMatches.length === 0 ? (
                    <p className={`text-xs ${theme.textSecondaryClass}`}>{t.noMatchesText}</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                      {liveSearchMatches.map((match) => {
                        const secTitle = uiLang === "en" ? match.sectionLabelEn : match.sectionLabelEs;
                        const kindLabel = uiLang === "en" ? match.tagEn : match.tagEs;
                        const metaLine = [
                          kindLabel,
                          secTitle,
                          match.demo && !kindLabel.includes("DEMO") ? "DEMO" : null,
                          match.pending && !kindLabel.includes("Pend") ? t.pendingLabel : null,
                        ]
                          .filter(Boolean)
                          .join(" · ");

                        if (match.url) {
                          return (
                            <a
                              key={match.id}
                              href={match.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${theme.cardInteractiveClass}`}
                            >
                              <div className="min-w-0">
                                <p className={`text-xs font-bold truncate ${theme.textPrimaryClass}`}>{match.name}</p>
                                <p className={`text-[11px] truncate ${theme.textSecondaryClass}`}>{metaLine}</p>
                              </div>
                              <ExternalLink className={`w-3.5 h-3.5 shrink-0 ${theme.textAccentClass}`} />
                            </a>
                          );
                        }

                        return (
                          <button
                            key={match.id}
                            type="button"
                            onClick={() => {
                              if (match.onSelectInternal) match.onSelectInternal();
                              else openSection(match.sectionId);
                            }}
                            className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${theme.cardInteractiveClass}`}
                          >
                            <div className="min-w-0">
                              <p className={`text-xs font-bold truncate ${theme.textPrimaryClass}`}>{match.name}</p>
                              <p className={`text-[11px] truncate ${theme.textSecondaryClass}`}>{metaLine}</p>
                            </div>
                            <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${theme.textAccentClass}`} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Live AI Search Results (only when executed) */}
              {searchError && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-950/60 p-4 text-xs text-rose-200">
                  {searchError}
                </div>
              )}

              {searchResult && (
                <div className={`rounded-2xl border p-5 space-y-4 ${theme.cardClass}`}>
                  <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${theme.borderClass}`}>
                    <h2 className={`text-sm font-bold ${theme.textPrimaryClass}`}>
                      «{lastSearchedQuery}»
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSearchResult(null)}
                      aria-label="Cerrar resultados"
                      className={`min-h-[36px] min-w-[36px] rounded-lg border flex items-center justify-center ${theme.borderClass} ${theme.textPrimaryClass}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line ${theme.textPrimaryClass}`}>
                    {searchResult.answer}
                  </div>
                  {searchResult.sources.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {searchResult.sources.map((src) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${theme.subCardClass}`}
                        >
                          <span className={`text-xs font-medium truncate ${theme.textPrimaryClass}`}>{src.title}</span>
                          <ExternalLink className={`w-3.5 h-3.5 shrink-0 ${theme.textAccentClass}`} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        ) : (
          /* ==================== INTERNAL VIEW FOR SELECTED SECTION ONLY ==================== */
          <div className="space-y-6 animate-fadeIn">
            {/* Persistent Section Header (Breadcrumb lives in sticky header) */}
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${theme.borderClass}`}>
              <p className={`text-xs font-mono ${theme.textSecondaryClass}`}>
                Sistemobile Blue ·{" "}
                {uiLang === "en"
                  ? SECTION_CARDS_META.find((s) => s.id === activeHomeSection)?.titleEn
                  : SECTION_CARDS_META.find((s) => s.id === activeHomeSection)?.titleEs}
              </p>
            </div>

            {/* a) NODOS DEL ECOSISTEMA */}
            {activeHomeSection === "nodes" && (
              <section className={`rounded-3xl border p-5 md:p-6 space-y-5 ${theme.cardClass}`}>
                <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${theme.borderClass}`}>
                  <div className="space-y-1">
                    <h1 className={`text-xl md:text-2xl font-extrabold ${theme.textPrimaryClass}`}>
                      {t.nodesTitle}
                    </h1>
                    <p className={`text-xs ${theme.textSecondaryClass}`}>{t.nodesDesc}</p>
                  </div>
                  <p className={`text-xs font-mono tabular-nums font-semibold ${theme.textAccentClass}`}>
                    {onlineNodesCount} {uiLang === "es" ? "nodos en línea" : "online nodes"} · {pendingNodesCount}{" "}
                    {t.pendingLabel}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {ECOSYSTEM_NODES.map((node) => {
                    const statusText = uiLang === "en" ? node.statusEn : node.statusEs;
                    const descText = uiLang === "en" ? node.descEn : node.descEs;

                    if (!node.url) {
                      return (
                        <div
                          key={node.name}
                          className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 opacity-85 ${theme.subCardClass}`}
                        >
                          <div className="space-y-1.5">
                            <p className={`text-[11px] font-mono ${theme.textAccentClass}`}>{statusText}</p>
                            <h2 className={`text-sm font-bold ${theme.textPrimaryClass}`}>{node.name}</h2>
                            <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>{descText}</p>
                          </div>
                          <div className={`pt-2 border-t text-[11px] font-mono italic ${theme.borderClass} ${theme.textAccentClass}`}>
                            {t.pendingLabel}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <a
                        key={node.name}
                        href={node.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 min-h-[120px] ${theme.cardInteractiveClass}`}
                      >
                        <div className="space-y-1.5">
                          <p className={`text-[11px] font-mono ${theme.textAccentClass}`}>{statusText}</p>
                          <h2 className={`text-sm font-bold ${theme.textPrimaryClass}`}>{node.name}</h2>
                          <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>{descText}</p>
                        </div>
                        <div
                          className={`flex items-center justify-between pt-2 border-t text-xs font-semibold ${theme.borderClass} ${theme.textAccentClass}`}
                        >
                          <span className="truncate max-w-[190px] font-mono text-[11px] opacity-80">
                            {node.url.replace(/^https?:\/\//, "")}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </div>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* b) NAVEGADORES */}
            {activeHomeSection === "browsers" && (
              <section className="space-y-4">
                <div className="space-y-1">
                  <h1 className={`text-xl md:text-2xl font-extrabold ${theme.textPrimaryClass}`}>
                    {t.browsersTitle}
                  </h1>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>{t.browsersDesc}</p>
                </div>

                {/* External Browser Doors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {BROWSER_EXTERNAL_DOORS.map((door) => (
                    <a
                      key={door.id}
                      href={door.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`rounded-2xl border p-5 flex items-center justify-between gap-4 transition-all min-h-[96px] ${theme.cardInteractiveClass}`}
                    >
                      <div className="space-y-1 min-w-0">
                        <p className={`text-[11px] font-mono ${theme.textAccentClass}`}>
                          {uiLang === "en" ? door.tagEn : door.tagEs}
                        </p>
                        <h2 className={`text-base font-bold ${theme.textPrimaryClass}`}>{door.name}</h2>
                        <p className={`text-xs truncate ${theme.textSecondaryClass}`}>
                          {uiLang === "en" ? door.descEn : door.descEs}
                        </p>
                      </div>
                      <ExternalLink className={`w-5 h-5 shrink-0 ${theme.textAccentClass}`} />
                    </a>
                  ))}
                </div>

                {/* Internal Browser Door: Incógnito SXwelft (DEMO + existing image + internal view) */}
                <div className={`rounded-3xl overflow-hidden border ${theme.cardClass}`}>
                  <div className="flex flex-col md:flex-row items-stretch">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setShowWelftStudio(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setShowWelftStudio(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }}
                      aria-label="Abrir SkanerAI Incógnito WELFT Browser Studio"
                      className="relative md:w-5/12 h-52 sm:h-60 md:h-auto min-h-[200px] overflow-hidden cursor-pointer group"
                    >
                      <img
                        src={WELFT_HERO_IMAGE}
                        alt="Incógnito SXwelft"
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                        <span className="flex items-center gap-1.5">
                          <EyeOff className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Incógnito SXwelft</span>
                        </span>
                        <span className="font-mono text-[11px] text-emerald-300">DEMO</span>
                      </div>
                    </div>

                    <div className="p-5 md:p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <p className={`text-[11px] font-mono font-bold ${theme.textAccentClass}`}>
                          {t.incognitoDemoTag}
                        </p>
                        <h2 className={`text-lg md:text-xl font-black tracking-tight ${theme.textPrimaryClass}`}>
                          SkanerAI Incógnito WELFT Browser Studio
                        </h2>
                        <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>{t.incognitoDesc}</p>
                      </div>

                      <div className={`pt-3 flex flex-wrap items-center justify-between gap-3 border-t ${theme.borderClass}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setShowWelftStudio(true);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className={`min-h-[46px] px-6 rounded-2xl font-bold text-sm flex items-center gap-2 transition-all ${theme.primaryButtonClass}`}
                        >
                          <EyeOff className="w-4 h-4" />
                          <span>{t.incognitoOpenBtn}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <span className={`text-[11px] font-mono ${theme.textSecondaryClass}`}>
                          {t.internalOpen}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* c) STUDIOS */}
            {activeHomeSection === "studios" && (
              <section className={`rounded-3xl border p-5 md:p-6 space-y-5 ${theme.cardClass}`}>
                <div className="space-y-1">
                  <h1 className={`text-xl md:text-2xl font-extrabold ${theme.textPrimaryClass}`}>
                    {t.studiosTitle}
                  </h1>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>{t.studiosDesc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {STUDIO_DOORS.map((studio) => {
                    if (studio.id === "studio-minomus") {
                      return (
                        <div
                          key={studio.id}
                          className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 min-h-[140px] ${theme.cardClass}`}
                        >
                          <div className="space-y-1.5">
                            <p className={`text-[11px] font-mono ${theme.textAccentClass}`}>
                              {uiLang === "en" ? studio.tagEn : studio.tagEs}
                            </p>
                            <h2 className={`text-base font-bold ${theme.textPrimaryClass}`}>{studio.name}</h2>
                            <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>
                              {uiLang === "en" ? studio.descEn : studio.descEs}
                            </p>
                          </div>
                          <div className={`pt-3 border-t space-y-2.5 ${theme.borderClass}`}>
                            <a
                              href={STUDIO_SUBSCRIPTION_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`w-full min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${theme.primaryButtonClass}`}
                            >
                              <span>{uiLang === "en" ? "Studio Subscription" : "Suscripción al Studio"}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setStudioMinomusInfoOpen(true)}
                              className="w-full text-left text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline transition-colors cursor-pointer py-0.5"
                            >
                              {uiLang === "en"
                                ? "Information details & access number"
                                : "Detalles de información y número de acceso"}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    const primaryTag = uiLang === "en" ? studio.tagEn : studio.tagEs;
                    const secondaryTag = uiLang === "en" ? studio.secondaryTagEn : studio.secondaryTagEs;
                    const metaLabel = secondaryTag ? `${primaryTag} · ${secondaryTag}` : primaryTag;
                    return (
                      <a
                        key={studio.id}
                        href={studio.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group rounded-2xl border p-5 flex flex-col justify-between gap-4 min-h-[140px] transition-all ${theme.cardInteractiveClass}`}
                      >
                        <div className="space-y-1.5">
                          <p className={`text-[11px] font-mono ${theme.textAccentClass}`}>{metaLabel}</p>
                          <h2 className={`text-base font-bold ${theme.textPrimaryClass}`}>{studio.name}</h2>
                          <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>
                            {uiLang === "en" ? studio.descEn : studio.descEs}
                          </p>
                        </div>
                        <div
                          className={`flex items-center justify-between pt-2 border-t text-xs font-semibold ${theme.borderClass} ${theme.textAccentClass}`}
                        >
                          <span className="truncate font-mono text-[11px] opacity-80">
                            {studio.url.replace(/^https?:\/\//, "")}
                          </span>
                          <ExternalLink className="w-4 h-4 shrink-0" />
                        </div>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* d) AEROPUERTO DE BOTS */}
            {activeHomeSection === "bots" && (
              <section className={`rounded-3xl border p-5 md:p-6 space-y-5 ${theme.cardClass}`}>
                <div className="space-y-1">
                  <h1 className={`text-xl md:text-2xl font-extrabold ${theme.textPrimaryClass}`}>
                    {t.botsTitle}
                  </h1>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>{t.botsDesc}</p>
                </div>

                <a
                  href={BOT_AIRPORT_DOOR.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-5 px-6 rounded-2xl font-extrabold text-lg md:text-xl flex items-center justify-between transition-all ${theme.primaryButtonClass}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="text-3xl shrink-0">✈️</span>
                    <div className="text-left min-w-0">
                      <p className="text-lg md:text-xl font-black tracking-tight">{BOT_AIRPORT_DOOR.name}</p>
                      <p className="text-xs font-semibold opacity-85 truncate">
                        {uiLang === "en" ? BOT_AIRPORT_DOOR.descEn : BOT_AIRPORT_DOOR.descEs}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-6 h-6 shrink-0" />
                </a>

                <div className={`pt-3 border-t flex flex-wrap items-center justify-between gap-3 ${theme.borderClass}`}>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>
                    {uiLang === "en"
                      ? "Need to inspect local bots, attachable tools, or ChaTLD SAI status?"
                      : "¿Quieres consultar el catálogo interno de bots, herramientas anexables y ChaTLD SAI?"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBotAirport(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold flex items-center gap-2 ${theme.secondaryButtonClass}`}
                  >
                    <Plane className="w-4 h-4" />
                    <span>{t.botsOpenCatalog}</span>
                  </button>
                </div>
              </section>
            )}

            {/* e) BILLETERA */}
            {activeHomeSection === "wallet" && (
              <section className={`rounded-3xl border p-5 md:p-7 space-y-6 ${theme.cardClass}`}>
                <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${theme.borderClass}`}>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h1 className={`text-xl md:text-2xl font-black tracking-tight ${theme.textPrimaryClass}`}>
                        {t.walletTitle}
                      </h1>
                      <span className={`text-xs font-mono font-bold ${theme.textAccentClass}`}>
                        · {t.walletDemoTag}
                      </span>
                    </div>
                    <p className={`text-xs ${theme.textSecondaryClass}`}>{t.walletDesc}</p>
                  </div>
                  <p className={`text-xs font-mono font-bold tabular-nums ${theme.textAccentClass}`}>
                    {t.walletBalance}
                  </p>
                </div>

                {/* Security Warning Notice (no seed/private key inputs, no real payments) */}
                <div className={`rounded-2xl border p-4 text-xs flex items-start gap-2.5 ${theme.subCardClass} ${theme.textPrimaryClass}`}>
                  <Shield className={`w-4 h-4 shrink-0 mt-0.5 ${theme.textAccentClass}`} />
                  <div>
                    <span className="font-bold">{t.walletNoticeTitle}</span> {t.walletNoticeBody}
                  </div>
                </div>

                {/* Daily DEMO Statistics */}
                <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCardClass}`}>
                  <div className={`flex items-center justify-between gap-2 border-b pb-2 ${theme.borderClass}`}>
                    <h2 className={`text-xs font-bold ${theme.textAccentClass}`}>📊 {t.walletStatsTitle}</h2>
                    <span className={`text-[11px] font-mono ${theme.textSecondaryClass}`}>{t.walletDemoOnly}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className={`rounded-xl p-3 border ${theme.cardClass}`}>
                      <p className={`text-[11px] ${theme.textSecondaryClass}`}>{t.walletStatQueries}</p>
                      <p className={`text-sm font-bold font-mono tabular-nums ${theme.textPrimaryClass}`}>14,890</p>
                    </div>
                    <div className={`rounded-xl p-3 border ${theme.cardClass}`}>
                      <p className={`text-[11px] ${theme.textSecondaryClass}`}>{t.walletStatBots}</p>
                      <p className={`text-sm font-bold font-mono tabular-nums ${theme.textPrimaryClass}`}>7 / 8</p>
                    </div>
                    <div className={`rounded-xl p-3 border ${theme.cardClass}`}>
                      <p className={`text-[11px] ${theme.textSecondaryClass}`}>{t.walletStatLatency}</p>
                      <p className={`text-sm font-bold font-mono tabular-nums ${theme.textPrimaryClass}`}>124 ms</p>
                    </div>
                    <div className={`rounded-xl p-3 border ${theme.cardClass}`}>
                      <p className={`text-[11px] ${theme.textSecondaryClass}`}>{t.walletStatTx}</p>
                      <p className={`text-sm font-bold font-mono tabular-nums ${theme.textPrimaryClass}`}>142 DEMO</p>
                    </div>
                  </div>
                </div>

                {/* Existing Subscription and Account */}
                <button
                  type="button"
                  onClick={onOpenPlatformFunctions}
                  className={`w-full rounded-2xl border p-4 transition-all flex items-center justify-between gap-3 min-h-[56px] text-left ${theme.cardInteractiveClass}`}
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-bold ${theme.textPrimaryClass}`}>{t.walletSubscriptionTitle}</p>
                    <p className={`text-xs ${theme.textSecondaryClass}`}>{t.walletSubscriptionDesc}</p>
                  </div>
                  <span className={`text-xs font-bold shrink-0 ${theme.textAccentClass}`}>
                    {t.walletSubscriptionAction}
                  </span>
                </button>
              </section>
            )}

            {/* f) HERRAMIENTAS */}
            {activeHomeSection === "tools" && (
              <div className="space-y-6">
                <div className="space-y-1">
                  <h1 className={`text-xl md:text-2xl font-extrabold ${theme.textPrimaryClass}`}>
                    {t.toolsTitle}
                  </h1>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>{t.toolsDesc}</p>
                </div>

                {/* Built-in Sistemobile Tools */}
                <section className={`rounded-3xl border p-5 space-y-4 ${theme.cardClass}`}>
                  <h2 className={`text-sm md:text-base font-bold ${theme.textAccentClass}`}>
                    {t.toolsModulesTitle}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {PLATFORM_TOOL_DOORS.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => onEnterPlatform(tool.navSection)}
                        className={`rounded-2xl border p-4 text-left flex flex-col justify-between gap-2 min-h-[104px] transition-all ${theme.cardInteractiveClass}`}
                      >
                        <div>
                          <p className={`text-[10px] font-mono font-semibold mb-1 ${theme.textAccentClass}`}>
                            {uiLang === "en" ? tool.kindEn : tool.kindEs}
                          </p>
                          <p className={`text-sm font-bold ${theme.textPrimaryClass}`}>
                            {uiLang === "en" ? tool.nameEn : tool.nameEs}
                          </p>
                          <p className={`text-xs mt-1 ${theme.textSecondaryClass}`}>
                            {uiLang === "en" ? tool.descEn : tool.descEs}
                          </p>
                        </div>
                        <span className={`text-[11px] font-semibold ${theme.textAccentClass}`}>
                          {t.openLink} →
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Open Access to External Web Pages & Public Servers */}
                <section className={`rounded-3xl border p-5 space-y-4 ${theme.cardClass}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h2 className={`text-sm md:text-base font-bold flex items-center gap-2 ${theme.textAccentClass}`}>
                        <Globe className="w-4 h-4" />
                        <span>{t.toolsWebTitle}</span>
                      </h2>
                      <p className={`text-xs ${theme.textSecondaryClass}`}>{t.toolsWebDesc}</p>
                    </div>
                    <a
                      href="https://sxcaner.company"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 ${theme.primaryButtonClass}`}
                    >
                      <span>sxcaner.company</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void inspectPublicUrl(directUrlInput);
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      value={directUrlInput}
                      onChange={(e) => setDirectUrlInput(e.target.value)}
                      placeholder="https://ejemplo.com o dominio público..."
                      className={`flex-1 min-h-[42px] px-3.5 rounded-xl border text-xs font-mono focus:outline-none ${theme.inputWrapperClass} ${theme.inputTextClass}`}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={exploringWeb}
                        className={`min-h-[42px] px-4 rounded-xl text-xs font-bold disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap ${theme.primaryButtonClass}`}
                      >
                        {exploringWeb ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Server className="w-3.5 h-3.5" />}
                        {t.toolsWebConsult}
                      </button>
                      <a
                        href={/^https?:\/\//i.test(directUrlInput) ? directUrlInput : `https://${directUrlInput}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${theme.secondaryButtonClass}`}
                      >
                        {t.toolsWebOpen}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </form>

                  <div className="flex flex-wrap items-center gap-2">
                    {PUBLIC_WEB_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => void inspectPublicUrl(preset.url)}
                        className={`min-h-[34px] px-3 rounded-lg border text-xs ${theme.secondaryButtonClass}`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {webExploreError && (
                    <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl p-3">
                      {webExploreError}
                    </p>
                  )}

                  {webExploreResult && (
                    <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCardClass}`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${theme.borderClass}`}>
                        <div className="min-w-0">
                          <p className={`text-xs font-mono tabular-nums truncate ${theme.textAccentClass}`}>
                            HTTP {webExploreResult.status} · {webExploreResult.latencyMs} ms ·{" "}
                            {webExploreResult.contentType}
                            {webExploreResult.serverHeader ? ` · Server: ${webExploreResult.serverHeader}` : ""}
                          </p>
                          <h3 className={`text-sm font-bold truncate ${theme.textPrimaryClass}`}>
                            {webExploreResult.title}
                          </h3>
                        </div>
                        <a
                          href={webExploreResult.finalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 ${theme.primaryButtonClass}`}
                        >
                          {t.openLink}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      {webExploreResult.description && (
                        <p className={`text-xs ${theme.textSecondaryClass}`}>{webExploreResult.description}</p>
                      )}
                      <pre
                        className={`text-xs font-mono rounded-xl p-3 max-h-52 overflow-y-auto whitespace-pre-wrap leading-relaxed border ${theme.cardClass} ${theme.textPrimaryClass}`}
                      >
                        {webExploreResult.previewText || "(Sin contenido textual legible)"}
                      </pre>
                      {webExploreResult.links.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {webExploreResult.links.slice(0, 10).map((lnk) => (
                            <button
                              key={lnk.uri}
                              type="button"
                              onClick={() => void inspectPublicUrl(lnk.uri)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] truncate max-w-[220px] ${theme.secondaryButtonClass}`}
                            >
                              {lnk.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* Trending Searches */}
                <section className={`rounded-3xl border p-5 space-y-3 ${theme.cardClass}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className={`text-base font-bold ${theme.textAccentClass}`}>{t.toolsTrendingTitle}</h2>
                    <span className={`text-xs ${theme.textSecondaryClass}`}>{t.toolsTrendingHint}</span>
                  </div>
                  <div className={`divide-y ${theme.borderClass}`}>
                    {IMAGE_TRENDING_SEARCHES.map((trend) => (
                      <button
                        key={trend}
                        type="button"
                        onClick={() => {
                          setActiveHomeSection(null);
                          void executeGoogleSearch(trend, "all");
                        }}
                        className={`w-full min-h-[46px] py-2 text-left flex items-center gap-3 text-sm font-medium transition-colors ${theme.textPrimaryClass} hover:opacity-80`}
                      >
                        <Flame className={`w-4 h-4 shrink-0 ${theme.textAccentClass}`} />
                        <span className="truncate">{trend}</span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* g) MUSA / MINOMUS */}
            {activeHomeSection === "musa" && (
              <section className={`rounded-3xl border p-5 md:p-6 space-y-4 ${theme.cardClass}`}>
                <div className={`flex flex-wrap items-start justify-between gap-3 border-b pb-3 ${theme.borderClass}`}>
                  <div className="space-y-1">
                    <p className={`text-xs font-semibold ${theme.textAccentClass}`}>{t.musaTitle}</p>
                    <h1 className={`text-base md:text-lg font-bold ${theme.textPrimaryClass}`}>
                      {t.musaAccountLine}
                    </h1>
                    <p className={`text-xs ${theme.textSecondaryClass}`}>{t.musaDesc}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActivePdfModal({ title: "MEMORY.md · Memoria de Musa", url: MUSE_MEMORY_PDF })}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${theme.secondaryButtonClass}`}
                    >
                      <FileText className={`w-3.5 h-3.5 ${theme.textAccentClass}`} />
                      {t.musaMemoryPdf}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePdfModal({ title: "SOUL.md · Alma de Musa", url: MUSE_SOUL_PDF })}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${theme.secondaryButtonClass}`}
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${theme.textAccentClass}`} />
                      {t.musaSoulPdf}
                    </button>
                  </div>
                </div>

                {/* Chat History */}
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {museMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl p-3.5 space-y-1.5 text-xs md:text-sm ${
                        msg.role === "user"
                          ? `${theme.primaryButtonClass} font-medium ml-8`
                          : `border ${theme.subCardClass} ${theme.textPrimaryClass} mr-4`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] opacity-75 font-mono tabular-nums">
                        <span>{msg.role === "user" ? "henrybojorquez24@gmail.com" : "Minomus✹ · ga-meta@muse.ai"}</span>
                        <span>
                          {msg.latencyMs ? `${msg.latencyMs} ms · ` : ""}
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className={`pt-1.5 border-t flex flex-wrap gap-2 ${theme.borderClass}`}>
                          {msg.sources.slice(0, 3).map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`text-[11px] hover:underline flex items-center gap-1 ${theme.textAccentClass}`}
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span className="truncate max-w-[160px]">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {museError && <p className="text-xs text-rose-400">{museError}</p>}

                {/* Composer */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendToMuse(museInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={museInput}
                    onChange={(e) => setMuseInput(e.target.value)}
                    placeholder={t.musaPlaceholder}
                    className={`flex-1 min-h-[44px] px-3.5 rounded-xl border text-xs md:text-sm focus:outline-none ${theme.inputWrapperClass} ${theme.inputTextClass}`}
                  />
                  <button
                    type="submit"
                    disabled={museLoading || !museInput.trim()}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-bold disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap ${theme.primaryButtonClass}`}
                  >
                    {museLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {t.musaSend}
                  </button>
                </form>

                {/* Quick Local Memory Note Adder */}
                <div className={`pt-2 border-t space-y-2 ${theme.borderClass}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newMemoryNote}
                      onChange={(e) => setNewMemoryNote(e.target.value)}
                      placeholder={t.musaNotePlaceholder}
                      className={`flex-1 min-h-[40px] px-3 rounded-lg border text-xs focus:outline-none ${theme.inputWrapperClass} ${theme.inputTextClass}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMemoryNote.trim()) return;
                        setCustomMemoryNotes((prev) => [newMemoryNote.trim(), ...prev].slice(0, 15));
                        setNewMemoryNote("");
                      }}
                      className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-semibold flex items-center gap-1 ${theme.secondaryButtonClass}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t.musaRemember}
                    </button>
                  </div>
                  {customMemoryNotes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {customMemoryNotes.map((note, idx) => (
                        <span
                          key={`${note}_${idx}`}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] ${theme.subCardClass} ${theme.textPrimaryClass}`}
                        >
                          <span className="max-w-[200px] truncate">{note}</span>
                          <button
                            type="button"
                            onClick={() => setCustomMemoryNotes((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Eliminar nota"
                            className="opacity-70 hover:text-rose-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* h) AJUSTES */}
            {activeHomeSection === "settings" && (
              <section className={`rounded-3xl border p-5 md:p-6 space-y-6 ${theme.cardClass}`}>
                <div className="space-y-1">
                  <h1 className={`text-xl md:text-2xl font-extrabold ${theme.textPrimaryClass}`}>
                    {t.settingsTitle}
                  </h1>
                  <p className={`text-xs ${theme.textSecondaryClass}`}>{t.settingsDesc}</p>
                </div>

                {/* 3) 8 Styles Selector */}
                <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCardClass}`}>
                  <div className="space-y-0.5">
                    <h2 className={`text-sm font-bold flex items-center gap-2 ${theme.textAccentClass}`}>
                      <Palette className="w-4 h-4" />
                      <span>{t.settingsStylesTitle}</span>
                    </h2>
                    <p className={`text-xs ${theme.textSecondaryClass}`}>{t.settingsStylesDesc}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {WWBOOK_STYLES.map((st) => {
                      const selected = st.id === styleId;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStyleId(st.id)}
                          className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                            selected ? `${theme.primaryButtonClass} border-transparent` : theme.cardInteractiveClass
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-full shrink-0 border border-white/40 shadow-sm ${st.swatchClass}`}
                            />
                            <span
                              className={`text-xs font-bold truncate ${
                                selected ? "" : theme.textPrimaryClass
                              }`}
                            >
                              {uiLang === "en" ? st.nameEn : st.nameEs}
                            </span>
                          </div>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4) Language, Dark Mode, Region, Config & Privacy */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Language */}
                  <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCardClass}`}>
                    <div>
                      <h2 className={`text-sm font-bold flex items-center gap-2 ${theme.textAccentClass}`}>
                        <Languages className="w-4 h-4" />
                        <span>{t.settingsLangTitle}</span>
                      </h2>
                      <p className={`text-xs mt-0.5 ${theme.textSecondaryClass}`}>{t.settingsLangDesc}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setUiLang("es")}
                        className={`min-h-[42px] flex-1 px-3 rounded-xl border text-xs font-bold ${
                          uiLang === "es" ? theme.primaryButtonClass : theme.secondaryButtonClass
                        }`}
                      >
                        🌐 Español
                      </button>
                      <button
                        type="button"
                        onClick={() => setUiLang("en")}
                        className={`min-h-[42px] flex-1 px-3 rounded-xl border text-xs font-bold ${
                          uiLang === "en" ? theme.primaryButtonClass : theme.secondaryButtonClass
                        }`}
                      >
                        🌐 English
                      </button>
                    </div>
                  </div>

                  {/* Dark Theme + Region */}
                  <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCardClass}`}>
                    <h2 className={`text-sm font-bold ${theme.textAccentClass}`}>{t.settingsThemeTitle}</h2>
                    <button
                      type="button"
                      onClick={onToggleDarkMode}
                      className={`w-full min-h-[42px] px-4 rounded-xl border text-xs font-bold flex items-center justify-between ${theme.secondaryButtonClass}`}
                    >
                      <span>{darkMode ? t.settingsThemeOn : t.settingsThemeOff}</span>
                      <span className="font-mono">{darkMode ? "ON" : "OFF"}</span>
                    </button>

                    <div className="space-y-1.5 pt-1">
                      <p className={`text-xs font-semibold ${theme.textSecondaryClass}`}>{t.settingsRegionTitle}</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(["México", "Global", "España", "EE.UU."] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setRegion(r)}
                            className={`min-h-[36px] px-2 rounded-lg border text-xs font-semibold truncate ${
                              region === r ? theme.primaryButtonClass : theme.secondaryButtonClass
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Studio Minomus Password Confirmation & WWsmobile Welcome */}
                <StudioMinomusSettingsCard
                  user={user}
                  authLoading={authLoading}
                  onSignInGoogle={onSignInGoogle}
                  session={studioMinomusSession}
                  onConfirmSettings={onConfirmStudioMinomusSettings}
                  defaultExpanded
                />

                {/* Platform Config & Privacy */}
                <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${theme.subCardClass}`}>
                  <p className={`text-sm font-bold ${theme.textPrimaryClass}`}>{t.settingsConfigTitle}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenAjustesDrawer(true)}
                      className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold ${theme.secondaryButtonClass}`}
                    >
                      {t.settingsConfigBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrivacyOpen(true)}
                      className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold ${theme.secondaryButtonClass}`}
                    >
                      {t.settingsPrivacyBtn}
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Quiet Bottom Footer preserving México 🇲🇽 · Tema oscuro · Configuración · Privacidad */}
      <footer className={`relative z-20 border-t backdrop-blur-md transition-colors ${theme.footerClass}`}>
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium">
          <div className="relative">
            <button
              type="button"
              onClick={() => setRegionMenuOpen((prev) => !prev)}
              className="hover:opacity-80 py-1 px-1.5 rounded-lg"
            >
              {region} {flagEmoji}
            </button>
            {regionMenuOpen && (
              <div
                className={`absolute bottom-9 left-0 rounded-xl border p-1.5 shadow-xl min-w-[140px] z-30 ${theme.drawerBgClass}`}
              >
                {(["México", "Global", "España", "EE.UU."] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRegion(r);
                      setRegionMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs ${
                      region === r ? `${theme.primaryButtonClass} font-bold` : theme.textPrimaryClass
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={onToggleDarkMode} className="hover:opacity-80 py-1">
            {darkMode ? t.settingsThemeOn : t.settingsThemeOff}
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={onOpenPlatformFunctions} className="hover:opacity-80 py-1">
            {t.settingsConfigBtn}
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => setPrivacyOpen(true)} className="hover:opacity-80 py-1">
            {t.settingsPrivacyBtn}
          </button>
        </div>
      </footer>

      {/* PDF Viewer Modal for Musa MEMORY.md and SOUL.md */}
      {activePdfModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activePdfModal.title}
        >
          <div className={`w-full max-w-4xl h-[85vh] rounded-3xl border flex flex-col overflow-hidden ${theme.cardClass}`}>
            <div className={`px-5 py-3 border-b flex items-center justify-between gap-3 ${theme.borderClass}`}>
              <h3 className={`text-sm md:text-base font-bold truncate ${theme.textPrimaryClass}`}>
                {activePdfModal.title}
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activePdfModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 ${theme.primaryButtonClass}`}
                >
                  PDF
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setActivePdfModal(null)}
                  aria-label="Cerrar visor PDF"
                  className={`min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center ${theme.borderClass} ${theme.textPrimaryClass}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe title={activePdfModal.title} src={activePdfModal.url} className="w-full flex-1 bg-white" />
          </div>
        </div>
      )}

      {/* Privacy & Security Modal */}
      {privacyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.privacyTitle}
        >
          <div className={`w-full max-w-lg rounded-3xl border p-6 space-y-4 ${theme.cardClass}`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-base font-bold ${theme.textPrimaryClass}`}>{t.privacyTitle}</h3>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Cerrar privacidad"
                className={`min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center ${theme.borderClass} ${theme.textPrimaryClass}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs leading-relaxed ${theme.textSecondaryClass}`}>{t.privacyBody}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPrivacyOpen(false);
                  onEnterPlatform("seguridad");
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-bold ${theme.primaryButtonClass}`}
              >
                {t.privacyOpenSecurity}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Studio Minomus Information Details & Access Number Login Modal */}
      <StudioMinomusAccessModal
        open={studioMinomusInfoOpen}
        onClose={() => setStudioMinomusInfoOpen(false)}
        user={user}
        authLoading={authLoading}
        onSignInGoogle={onSignInGoogle}
        session={studioMinomusSession}
        onLogin={onLoginStudioMinomus}
        onLogout={onLogoutStudioMinomus}
        onOpenAjustes={() => onOpenAjustesDrawer(true)}
      />
    </div>
  );
}
