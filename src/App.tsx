import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { ArrowLeft, Camera, Eye, EyeOff, Languages, LayoutGrid, Lock, Menu, MoreVertical, Search, Settings, ShieldCheck, Sparkles, Unlock, X, Zap } from "lucide-react";
import { AiHubView } from "./components/AiHubView";
import { AiModeView } from "./components/AiModeView";
import { AiOsAgentView } from "./components/AiOsAgentView";
import { AIStudioMobileView } from "./components/AIStudioMobileView";
import { LensView } from "./components/LensView";
import { MatrixCloudBackdrop } from "./components/MatrixCloudBackdrop";
import { OfflineIndicator } from "./components/PWAInstallControls";
import { PlatformFunctionsModal } from "./components/PlatformFunctionsModal";
import { SearchGoView } from "./components/SearchGoView";
import { SecuritySyncView } from "./components/SecuritySyncView";
import { BROWSER_ENGINES_AI, SettingsToolsPanel } from "./components/SettingsToolsPanel";
import { StudioMinomusConfirmPayload, StudioMinomusLoginPayload } from "./components/StudioMinomusModals";
import { StudioWorkspace } from "./components/StudioWorkspace";
import { SxcnetStartPage } from "./components/SxcnetStartPage";
import { TabsDrawer } from "./components/TabsDrawer";
import { TranslateView } from "./components/TranslateView";
import { TutorialModal } from "./components/TutorialModal";
import { WelftIncognitoStudioView } from "./components/WelftIncognitoStudioView";
import { STARTER_STUDIO_FILES } from "./data/starterProject";
import {
  INITIAL_TABS,
  INITIAL_TAB_GROUPS,
  SUPPORTED_LANGUAGES,
} from "./data/sistemobileData";
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  requestMessagingSubscription,
  signInWithGooglePopup,
  signOutGoogle,
  subscribeForegroundMessaging,
} from "./lib/firebase";
import {
  AiMemoryItem,
  AiOsExecutedAction,
  BrowserTab,
  BrowsingHistoryEntry,
  FavoriteBookmark,
  MatrixBackgroundId,
  MsnInboxMessage,
  MsnNotificationSettings,
  NavSection,
  OsTask,
  StudioMinomusSession,
  TabGroup,
  UniversalDownloadRecord,
} from "./types";
import { StudioAppProject, StudioCheckpoint, StudioFilesMap } from "./types/studio";

function useLocalStorageState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [key, state]);

  return [state, setState];
}

function sanitizeAppFiles(files: StudioFilesMap): StudioFilesMap {
  const entries = Object.entries(files)
    .filter(([k, v]) => typeof k === "string" && k.trim().length > 0 && typeof v === "string")
    .slice(0, 20);
  if (entries.length === 0) {
    return { ...STARTER_STUDIO_FILES };
  }
  return Object.fromEntries(entries);
}

function buildValidAppId(prefix = "app"): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

const DEFAULT_LOCAL_APP: StudioAppProject = {
  id: "app_starter_1",
  ownerId: "local",
  name: "Planificador Rápido",
  description: "Aplicación inicial autoguardada en Sistemobile Studio",
  files: STARTER_STUDIO_FILES,
  updatedAtMs: Date.now(),
};

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Search }> = [
  { id: "buscar", label: "Buscar", icon: Search },
  { id: "ia", label: "Modo IA", icon: Sparkles },
  { id: "lens", label: "Lens", icon: Camera },
  { id: "traductor", label: "Traductor", icon: Languages },
  { id: "seguridad", label: "Seguridad", icon: ShieldCheck },
];

export default function App() {
  const [showStartPage, setShowStartPage] = useState<boolean>(true);
  const [activeSection, setActiveSection] = useState<NavSection>("buscar");
  const [aiWorkspaceMode, setAiWorkspaceMode] = useState<"aios" | "chat">("aios");
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | undefined>(undefined);
  const [tabsOpen, setTabsOpen] = useState(false);
  const [aiStudioDistractionFree, setAiStudioDistractionFree] = useLocalStorageState<boolean>(
    "sm_aistudio_distraction_free",
    true
  );

  // One-time onboarding tutorial modal state
  const [tutorialSeen, setTutorialSeen] = useLocalStorageState<boolean>("sm_tutorial_v1_seen", false);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => !tutorialSeen);

  const [darkMode, setDarkMode] = useLocalStorageState<boolean>("sm_matrix_theme_v2", true);
  const [matrixBg, setMatrixBg] = useLocalStorageState<MatrixBackgroundId>("sm_matrix_bg_v1", "classic");
  const [goMode, setGoMode] = useLocalStorageState<boolean>("sm_go_mode", false);
  const [enhancedProtection, setEnhancedProtection] = useLocalStorageState<boolean>("sm_enhanced_sec", true);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoOpenStudioSettings, setAutoOpenStudioSettings] = useState(false);
  const [moreInfoOpen, setMoreInfoOpen] = useState(false);

  // Studio Minomus subscription session held exclusively in React memory (never persisted to browser storage)
  const [studioMinomusSession, setStudioMinomusSession] = useState<StudioMinomusSession | null>(null);

  // Skaner INC-cr (Incógnito-Cloud Run) session state — never persisted to localStorage
  const [incognitoTabs, setIncognitoTabs] = useState<BrowserTab[]>([]);
  const [incognitoMode, setIncognitoMode] = useState<boolean>(false);
  const [incognitoLocked, setIncognitoLocked] = useState<boolean>(false);
  const [lockIncognitoOnLeave, setLockIncognitoOnLeave] = useLocalStorageState<boolean>(
    "sm_lock_incognito_on_leave_v1",
    false
  );
  const [blockThirdPartyCookiesIncognito, setBlockThirdPartyCookiesIncognito] = useState<boolean>(true);

  // Browser tools state: Auto AI Engine, Daily Auto-Purged History, Favorites, Recent Tabs, Downloads, Zoom, Preview
  const [autoEngineAi, setAutoEngineAi] = useLocalStorageState<boolean>("sm_auto_engine_ai_v1", true);
  const [selectedEngineId, setSelectedEngineId] = useLocalStorageState<string>(
    "sm_selected_engine_id_v1",
    "auto_google_gemini"
  );
  const [historyEnabled, setHistoryEnabled] = useLocalStorageState<boolean>("sm_history_enabled_v1", false);
  const [historyDayKey, setHistoryDayKey] = useLocalStorageState<string>(
    "sm_history_day_v1",
    new Date().toISOString().slice(0, 10)
  );
  const [historyEntries, setHistoryEntries] = useLocalStorageState<BrowsingHistoryEntry[]>(
    "sm_history_entries_v1",
    []
  );
  const [recentTabs, setRecentTabs] = useLocalStorageState<BrowsingHistoryEntry[]>("sm_recent_tabs_v1", []);
  const [favorites, setFavorites] = useLocalStorageState<FavoriteBookmark[]>("sm_favorites_v1", []);
  const [downloads, setDownloads] = useLocalStorageState<UniversalDownloadRecord[]>("sm_downloads_v1", []);
  const [platformZoom, setPlatformZoom] = useLocalStorageState<number>("sm_platform_zoom_v1", 100);
  const [previewOpen, setPreviewOpen] = useState(false);

  const primaryLanguage = "Español";
  const [secondaryLanguage, setSecondaryLanguage] = useLocalStorageState<string>("sm_second_lang", "Inglés");
  const [activeResultLanguage, setActiveResultLanguage] = useState<string>("Español");

  const [tabs, setTabs] = useLocalStorageState<BrowserTab[]>("sm_tabs", INITIAL_TABS);
  const [groups, setGroups] = useLocalStorageState<TabGroup[]>("sm_groups", INITIAL_TAB_GROUPS);
  const [activeTabId, setActiveTabId] = useState<string>(INITIAL_TABS[0].id);

  const [tasks, setTasks] = useLocalStorageState<OsTask[]>("sm_tasks", [
    {
      id: "task-1",
      title: "Revisar Protección Mejorada en Verificación de Seguridad",
      done: false,
      createdAt: "Hoy",
    },
  ]);

  const [memories, setMemories] = useLocalStorageState<AiMemoryItem[]>("sm_ai_memories", [
    {
      id: "mem-1",
      text: "Idioma principal Español, segundo idioma configurado para viajes",
      createdAt: "Inicial",
    },
    {
      id: "mem-2",
      text: "Priorizar respuestas prácticas y seguras con Protección Mejorada",
      createdAt: "Inicial",
    },
  ]);

  // Platform Functions Modal, Google Auth & Cloud Studio Apps
  const [platformModalOpen, setPlatformModalOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);

  const [localStudioApps, setLocalStudioApps] = useLocalStorageState<StudioAppProject[]>(
    "sm_studio_apps",
    [DEFAULT_LOCAL_APP]
  );
  const [cloudStudioApps, setCloudStudioApps] = useState<StudioAppProject[]>([]);
  const [activeStudioAppId, setActiveStudioAppId] = useLocalStorageState<string>(
    "sm_studio_active_id",
    DEFAULT_LOCAL_APP.id
  );
  const [studioCheckpoints, setStudioCheckpoints] = useState<StudioCheckpoint[]>([]);
  const cloudAppIdsRef = useRef<Set<string>>(new Set());

  // Firebase Messaging & msncorreodigital State
  const [localMsnSettings, setLocalMsnSettings] = useLocalStorageState<MsnNotificationSettings>("sm_msn_settings", {
    ownerId: "local",
    channel: "msncorreodigital",
    email: "msn@msn.com",
    supportEmail: "soportedigital@msndigital.com",
    subscribed: false,
    topics: ["security_alerts", "cloud_app_updates", "msncorreodigital_inbox", "ai_support"],
    pushPermission: typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  });
  const [cloudMsnSettings, setCloudMsnSettings] = useState<MsnNotificationSettings | null>(null);
  const hasCloudMsnSettingRef = useRef(false);

  const [localMsnMessages, setLocalMsnMessages] = useLocalStorageState<MsnInboxMessage[]>("sm_msn_inbox", [
    {
      id: "msg_welcome_1",
      ownerId: "local",
      sender: "soportedigital@msndigital.com",
      category: "ecosystem",
      subject: "Bienvenido a msncorreodigital · Ecosistema Sistemobile",
      body: "Cuenta vinculada a msn@msn.com (creada por skner18@gmail.com en AI Google Studio). Activa las notificaciones push para recibir alertas de seguridad, soporte IA y actualizaciones de tus apps en la nube.",
      read: false,
      createdAtMs: Date.now(),
    },
  ]);
  const [cloudMsnMessages, setCloudMsnMessages] = useState<MsnInboxMessage[]>([]);
  const cloudMsgIdsRef = useRef<Set<string>>(new Set());

  const isCloudVerified = Boolean(user && user.emailVerified);
  const studioApps = isCloudVerified && cloudStudioApps.length > 0 ? cloudStudioApps : localStudioApps;
  const activeStudioApp =
    studioApps.find((app) => app.id === activeStudioAppId) || studioApps[0] || DEFAULT_LOCAL_APP;
  const activeMsnSettings = isCloudVerified && cloudMsnSettings ? cloudMsnSettings : localMsnSettings;
  const activeMsnMessages = isCloudVerified && cloudMsnMessages.length > 0 ? cloudMsnMessages : localMsnMessages;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Apply platform zoom cleanly via root rem scale
  useEffect(() => {
    const safeZoom = Math.min(150, Math.max(75, platformZoom));
    document.documentElement.style.fontSize = `${(16 * safeZoom) / 100}px`;
    return () => {
      document.documentElement.style.fontSize = "16px";
    };
  }, [platformZoom]);

  // Automatic daily history purge for sistemobile blue INC
  useEffect(() => {
    const checkDayRollover = () => {
      const todayKey = new Date().toISOString().slice(0, 10);
      if (historyDayKey !== todayKey) {
        setHistoryDayKey(todayKey);
        setHistoryEntries([]);
      }
    };
    checkDayRollover();
    const timer = window.setInterval(checkDayRollover, 60_000);
    return () => window.clearInterval(timer);
  }, [historyDayKey, setHistoryDayKey, setHistoryEntries]);

  // Lock incognito tabs when user leaves Skaner INC-cr (if enabled in Privacy & Security)
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && lockIncognitoOnLeave && incognitoTabs.length > 0) {
        setIncognitoLocked(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [lockIncognitoOnLeave, incognitoTabs.length]);

  useEffect(() => {
    try {
      window.localStorage.removeItem("sm_passwords");
      window.localStorage.removeItem("sm_addresses");
      window.localStorage.removeItem("sm_cards");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Automatically enable Google Go data saver on slow connections / Save-Data, or Chrome Completo on fast links
  useEffect(() => {
    const nav = navigator as Navigator & {
      connection?: {
        saveData?: boolean;
        effectiveType?: string;
        addEventListener?: (type: string, listener: () => void) => void;
        removeEventListener?: (type: string, listener: () => void) => void;
      };
    };
    const conn = nav.connection;
    if (!conn) return;

    const syncConnectionMode = () => {
      const slowTypes = new Set(["slow-2g", "2g", "3g"]);
      const shouldUseGo = Boolean(conn.saveData || (conn.effectiveType && slowTypes.has(conn.effectiveType)));
      setGoMode(shouldUseGo);
    };

    syncConnectionMode();
    conn.addEventListener?.("change", syncConnectionMode);
    return () => {
      conn.removeEventListener?.("change", syncConnectionMode);
    };
  }, [setGoMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        try {
          const safeDisplayName = (nextUser.displayName || nextUser.email || "Usuario Google").slice(0, 120);
          await setDoc(doc(db, "users", nextUser.uid), {
            uid: nextUser.uid,
            displayName: safeDisplayName,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
          } catch {
            setAuthError("No se pudo sincronizar el perfil en Firestore.");
          }
        }
      } else {
        setCloudStudioApps([]);
        cloudAppIdsRef.current = new Set();
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const appsPath = `users/${user.uid}/apps`;
    const q = query(collection(db, "users", user.uid, "apps"), where("ownerId", "==", user.uid));

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        if (snapshot.empty) {
          const starterId = "app_starter_1";
          try {
            await setDoc(doc(db, "users", user.uid, "apps", starterId), {
              ownerId: user.uid,
              name: DEFAULT_LOCAL_APP.name.slice(0, 80),
              description: DEFAULT_LOCAL_APP.description.slice(0, 400),
              files: sanitizeAppFiles(DEFAULT_LOCAL_APP.files),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            try {
              handleFirestoreError(err, OperationType.CREATE, `${appsPath}/${starterId}`);
            } catch {
              setAuthError("No se pudo inicializar tu espacio en la nube.");
            }
          }
          return;
        }

        const loaded: StudioAppProject[] = snapshot.docs.map((snap) => {
          const data = snap.data() as Record<string, unknown>;
          const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
          return {
            id: snap.id,
            ownerId: String(data.ownerId || user.uid),
            name: String(data.name || "App sin título"),
            description: String(data.description || ""),
            files: sanitizeAppFiles((data.files as StudioFilesMap) || {}),
            githubRepo: typeof data.githubRepo === "string" ? data.githubRepo : undefined,
            githubUrl: typeof data.githubUrl === "string" ? data.githubUrl : undefined,
            updatedAtMs: updatedTs,
          };
        });

        loaded.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        cloudAppIdsRef.current = new Set(loaded.map((item) => item.id));
        setCloudStudioApps(loaded);
        // Mirror cloud apps locally so 'Mis Apps' remain accessible offline via Service Worker + local cache
        setLocalStudioApps(loaded);
        setActiveStudioAppId((prev) => (loaded.some((a) => a.id === prev) ? prev : loaded[0].id));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, appsPath);
        } catch {
          setAuthError("Error al sincronizar aplicaciones desde la nube.");
        }
      }
    );

    return () => unsubscribe();
  }, [user, setActiveStudioAppId, setLocalStudioApps]);

  // Firestore Messaging Settings & msncorreodigital Inbox Subscriptions
  useEffect(() => {
    if (!user || !user.emailVerified) {
      setCloudMsnSettings(null);
      setCloudMsnMessages([]);
      hasCloudMsnSettingRef.current = false;
      cloudMsgIdsRef.current = new Set();
      return;
    }

    const settingsQ = query(
      collection(db, "users", user.uid, "notificationSettings"),
      where("ownerId", "==", user.uid)
    );
    const unsubSettings = onSnapshot(
      settingsQ,
      (snap) => {
        const docSnap = snap.docs.find((d) => d.id === "msncorreodigital") || snap.docs[0];
        if (!docSnap) {
          hasCloudMsnSettingRef.current = false;
          setCloudMsnSettings(null);
          return;
        }
        hasCloudMsnSettingRef.current = true;
        const d = docSnap.data() as Record<string, unknown>;
        setCloudMsnSettings({
          ownerId: String(d.ownerId || user.uid),
          channel: "msncorreodigital",
          email: String(d.email || "msn@msn.com"),
          supportEmail: String(d.supportEmail || "soportedigital@msndigital.com"),
          subscribed: Boolean(d.subscribed),
          topics: Array.isArray(d.topics) ? d.topics.map(String) : [],
          pushPermission: (String(d.pushPermission || "default") as NotificationPermission | "unsupported"),
          fcmToken: typeof d.fcmToken === "string" ? d.fcmToken : undefined,
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/notificationSettings`);
        } catch {
          // Handled safely
        }
      }
    );

    const inboxQ = query(collection(db, "users", user.uid, "inboxMessages"), where("ownerId", "==", user.uid));
    const unsubInbox = onSnapshot(
      inboxQ,
      (snap) => {
        const items: MsnInboxMessage[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdMs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            ownerId: String(data.ownerId || user.uid),
            sender: String(data.sender || "soportedigital@msndigital.com"),
            category: (data.category as MsnInboxMessage["category"]) || "ecosystem",
            subject: String(data.subject || "Notificación msncorreodigital"),
            body: String(data.body || ""),
            read: Boolean(data.read),
            createdAtMs: createdMs,
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        cloudMsgIdsRef.current = new Set(items.map((m) => m.id));
        setCloudMsnMessages(items);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/inboxMessages`);
        } catch {
          // Handled safely
        }
      }
    );

    let unsubForeground = () => {};
    void subscribeForegroundMessaging((title, body) => {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification(title, { body, icon: "/pwa-192x192.png" });
      }
    }).then((fn) => {
      unsubForeground = fn;
    });

    return () => {
      unsubSettings();
      unsubInbox();
      unsubForeground();
    };
  }, [user]);

  const handleCloseTutorial = () => {
    setTutorialSeen(true);
    setTutorialOpen(false);
  };

  const recordHistoryAndRecent = (title: string, section: NavSection, url: string) => {
    if (incognitoMode) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const todayKey = new Date().toISOString().slice(0, 10);
    const entry: BrowsingHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 100),
      section,
      url,
      timestamp: nowTime,
      dayKey: todayKey,
    };
    setRecentTabs((prev) => [entry, ...prev.filter((r) => r.title !== entry.title)].slice(0, 12));
    if (historyEnabled) {
      setHistoryEntries((prev) => [entry, ...prev.slice(0, 49)]);
    }
  };

  const handleOpenIncognitoTab = (section: NavSection = "buscar", title = "Skaner INC-cr · Ventana privada") => {
    const newIncTab: BrowserTab = {
      id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      url: `https://skaner-inc-cr.cloud/${section}`,
      groupId: "incognito",
      section,
      device: "Skaner INC-cr",
      isIncognito: true,
    };
    setIncognitoTabs((prev) => [newIncTab, ...prev]);
    setIncognitoMode(true);
    setIncognitoLocked(false);
    setShowStartPage(false);
    setActiveSection(section);
    setMoreInfoOpen(false);
    setSettingsOpen(false);
    setLangMenuOpen(false);
  };

  const handleCloseIncognitoTab = (id: string) => {
    setIncognitoTabs((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        setIncognitoMode(false);
        setIncognitoLocked(false);
        setBlockThirdPartyCookiesIncognito(true);
      }
      return next;
    });
  };

  const handleCloseAllIncognito = () => {
    setIncognitoTabs([]);
    setIncognitoMode(false);
    setIncognitoLocked(false);
    setBlockThirdPartyCookiesIncognito(true);
    setLangMenuOpen(false);
  };

  const handleTriggerUniversalDownload = (filename: string, format: string, content: string, mimeType: string) => {
    try {
      const blob = new Blob([content], { type: mimeType || "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      // Safe fallback
    }
    const bytes = new Blob([content]).size;
    const sizeLabel = bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
    const rec: UniversalDownloadRecord = {
      id: `dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      filename,
      format,
      mimeType,
      sizeLabel,
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      contentPreview: content.slice(0, 140),
    };
    setDownloads((prev) => [rec, ...prev.slice(0, 29)]);
  };

  const handleAddFavorite = (title: string, url: string, section: NavSection = activeSection) => {
    const cleanTitle = title.trim() || `Sistemobile · ${section}`;
    const item: FavoriteBookmark = {
      id: `fav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle.slice(0, 100),
      url,
      section,
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setFavorites((prev) => [item, ...prev.filter((f) => f.title !== item.title)].slice(0, 30));
  };

  const handleNavigate = (section: NavSection, initialPrompt?: string) => {
    if (section === "ia" && initialPrompt) {
      setAiWorkspaceMode("chat");
      setAiInitialPrompt(initialPrompt);
    }
    setMoreInfoOpen(false);
    setSettingsOpen(false);
    setActiveSection(section);
    const labelMap: Record<NavSection, string> = {
      buscar: "Buscador Sistemobile",
      ia: "Modo IA y AI OS",
      lens: "Google Lens",
      traductor: "Traductor",
      seguridad: "Seguridad",
      studio: "Studio Apps",
      aihub: "Hub IA y PDF",
      aistudio: "AIStudio Móvil",
      welft: "Skaner Incógnito",
    };
    recordHistoryAndRecent(labelMap[section] || section, section, `https://sistemobile.google/${section}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEnterPlatform = (section: NavSection = "buscar", initialPrompt?: string) => {
    setShowStartPage(false);
    handleNavigate(section, initialPrompt);
  };

  const handleToggleActiveResultLanguage = () => {
    setActiveResultLanguage((prev) => (prev === primaryLanguage ? secondaryLanguage : primaryLanguage));
  };

  const handleChangeSecondaryLanguage = (lang: string) => {
    setSecondaryLanguage(lang);
    if (activeResultLanguage !== primaryLanguage) {
      setActiveResultLanguage(lang);
    }
  };

  const handleCreateTab = (title: string, section: NavSection, groupId: string) => {
    const newTab: BrowserTab = {
      id: `tab-${Date.now()}`,
      title,
      url: `https://sistemobile.google/${section}`,
      groupId,
      section,
      device: "Pixel 9 · Este teléfono",
    };
    setTabs((prev) => [newTab, ...prev]);
    setActiveTabId(newTab.id);
    setActiveSection(section);
  };

  const handleCreateGroup = (name: string) => {
    const palette: TabGroup["color"][] = ["cobalt", "emerald", "amber", "slate"];
    const nextGroup: TabGroup = {
      id: `grp-${Date.now()}`,
      name,
      color: palette[groups.length % palette.length],
    };
    setGroups((prev) => [...prev, nextGroup]);
  };

  const handleDeleteTab = (id: string) => {
    setTabs((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddTask = (title: string) => {
    setTasks((prev) => [
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        done: false,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddMemory = (text: string) => {
    setMemories((prev) => [
      {
        id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const handleExecuteAiOsAction = (action: AiOsExecutedAction) => {
    if (action.name === "open_app") {
      const target = String(action.args.section || "buscar") as NavSection;
      if (["buscar", "ia", "lens", "traductor", "seguridad", "studio", "aihub", "aistudio", "welft"].includes(target)) {
        setActiveSection(target);
      }
    } else if (action.name === "create_task") {
      const title = String(action.args.title || "").trim();
      if (title) handleAddTask(title);
    } else if (action.name === "toggle_setting") {
      const setting = String(action.args.setting || "");
      const enabled = Boolean(action.args.enabled);
      if (setting === "goMode") setGoMode(enabled);
      if (setting === "enhancedProtection") setEnhancedProtection(enabled);
      if (setting === "darkMode") setDarkMode(enabled);
    } else if (action.name === "save_memory") {
      const fact = String(action.args.fact || "").trim();
      if (fact) handleAddMemory(fact);
    } else if (action.name === "open_tab") {
      const title = String(action.args.title || "Nueva pestaña").trim();
      const rawSection = String(action.args.section || "buscar") as NavSection;
      const section = ["buscar", "ia", "lens", "traductor", "seguridad", "studio", "aihub", "aistudio", "welft"].includes(rawSection)
        ? rawSection
        : "buscar";
      const requestedGroup = String(action.args.groupName || "").toLowerCase();
      const matchedGroup =
        groups.find((g) => g.name.toLowerCase().includes(requestedGroup))?.id || groups[0]?.id || "grp-work";
      handleCreateTab(title, section, matchedGroup);
    }
  };

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithGooglePopup();
      if (!cred.user.emailVerified) {
        setAuthError("Tu cuenta de Google requiere correo verificado para sincronizar en Firestore.");
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "No se pudo iniciar sesión con Google.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError(null);
    try {
      await signOutGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Error al cerrar sesión.");
    }
  };

  const pushCheckpoint = (label: string, snapshotFiles: StudioFilesMap) => {
    setStudioCheckpoints((prev) => [
      {
        id: `cp_${Date.now()}`,
        label: label.slice(0, 80),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        files: { ...snapshotFiles },
      },
      ...prev.slice(0, 14),
    ]);
  };

  const handleCreateStudioApp = async (name: string, description: string) => {
    const cleanName = name.trim().slice(0, 80) || "Nueva App";
    const cleanDesc = description.trim().slice(0, 400);
    const id = buildValidAppId("app");
    const files = sanitizeAppFiles(STARTER_STUDIO_FILES);

    if (user && user.emailVerified) {
      setCloudSaving(true);
      try {
        await setDoc(doc(db, "users", user.uid, "apps", id), {
          ownerId: user.uid,
          name: cleanName,
          description: cleanDesc,
          files,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActiveStudioAppId(id);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/apps/${id}`);
        } catch {
          setAuthError("No se pudo crear la app en la nube.");
        }
      } finally {
        setCloudSaving(false);
      }
      return;
    }

    const nextApp: StudioAppProject = {
      id,
      ownerId: "local",
      name: cleanName,
      description: cleanDesc,
      files,
      updatedAtMs: Date.now(),
    };
    setLocalStudioApps((prev) => [nextApp, ...prev]);
    setActiveStudioAppId(id);
  };

  const handleRenameStudioApp = async (id: string, nextName: string) => {
    const cleanName = nextName.trim().slice(0, 80);
    if (!cleanName) return;

    if (user && user.emailVerified && cloudAppIdsRef.current.has(id)) {
      setCloudSaving(true);
      try {
        await updateDoc(doc(db, "users", user.uid, "apps", id), {
          name: cleanName,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/apps/${id}`);
        } catch {
          setAuthError("No se pudo renombrar la app en la nube.");
        }
      } finally {
        setCloudSaving(false);
      }
      return;
    }

    setLocalStudioApps((prev) =>
      prev.map((app) => (app.id === id ? { ...app, name: cleanName, updatedAtMs: Date.now() } : app))
    );
  };

  const handleDeleteStudioApp = async (id: string) => {
    if (studioApps.length <= 1) return;

    if (user && user.emailVerified && cloudAppIdsRef.current.has(id)) {
      setCloudSaving(true);
      try {
        await deleteDoc(doc(db, "users", user.uid, "apps", id));
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/apps/${id}`);
        } catch {
          setAuthError("No se pudo eliminar la app en la nube.");
        }
      } finally {
        setCloudSaving(false);
      }
      return;
    }

    setLocalStudioApps((prev) => {
      const filtered = prev.filter((app) => app.id !== id);
      if (activeStudioAppId === id && filtered[0]) {
        setActiveStudioAppId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleUpdateStudioFiles = async (nextFiles: StudioFilesMap, checkpointLabel?: string) => {
    const sanitized = sanitizeAppFiles(nextFiles);
    if (checkpointLabel) {
      pushCheckpoint(checkpointLabel, activeStudioApp.files);
    }

    const targetId = activeStudioApp.id;
    if (user && user.emailVerified && cloudAppIdsRef.current.has(targetId)) {
      setCloudSaving(true);
      try {
        await updateDoc(doc(db, "users", user.uid, "apps", targetId), {
          files: sanitized,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/apps/${targetId}`);
        } catch {
          setAuthError("No se pudieron guardar los archivos en la nube.");
        }
      } finally {
        setCloudSaving(false);
      }
      return;
    }

    setLocalStudioApps((prev) =>
      prev.map((app) =>
        app.id === targetId ? { ...app, files: sanitized, updatedAtMs: Date.now() } : app
      )
    );
  };

  const handleUpdateStudioGithub = async (id: string, repoName: string, repoUrl: string) => {
    const safeRepo = repoName.slice(0, 200);
    const safeUrl = repoUrl.slice(0, 300);

    if (user && user.emailVerified && cloudAppIdsRef.current.has(id)) {
      setCloudSaving(true);
      try {
        await updateDoc(doc(db, "users", user.uid, "apps", id), {
          githubRepo: safeRepo,
          githubUrl: safeUrl,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/apps/${id}`);
        } catch {
          setAuthError("No se pudo guardar la vinculación de GitHub.");
        }
      } finally {
        setCloudSaving(false);
      }
      return;
    }

    setLocalStudioApps((prev) =>
      prev.map((app) =>
        app.id === id ? { ...app, githubRepo: safeRepo, githubUrl: safeUrl, updatedAtMs: Date.now() } : app
      )
    );
  };

  const handleRestoreCheckpoint = (checkpoint: StudioCheckpoint) => {
    void handleUpdateStudioFiles(checkpoint.files, `Antes de restaurar: ${checkpoint.label}`);
  };

  const pushMsnMessage = async (
    sender: string,
    category: MsnInboxMessage["category"],
    subject: string,
    body: string
  ) => {
    const id = buildValidAppId("msg");
    const safeSender = sender.slice(0, 160);
    const safeSubject = subject.slice(0, 140);
    const safeBody = body.slice(0, 2000);

    if (typeof Notification !== "undefined" && Notification.permission === "granted" && activeMsnSettings.subscribed) {
      new Notification(safeSubject, { body: safeBody.slice(0, 140), icon: "/pwa-192x192.png" });
    }

    if (user && user.emailVerified) {
      try {
        await setDoc(doc(db, "users", user.uid, "inboxMessages", id), {
          ownerId: user.uid,
          sender: safeSender,
          category,
          subject: safeSubject,
          body: safeBody,
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/inboxMessages/${id}`);
        } catch {
          // Handled safely
        }
      }
      return;
    }

    setLocalMsnMessages((prev) => [
      {
        id,
        ownerId: "local",
        sender: safeSender,
        category,
        subject: safeSubject,
        body: safeBody,
        read: false,
        createdAtMs: Date.now(),
      },
      ...prev.slice(0, 24),
    ]);
  };

  const handleToggleMsnSubscribe = async (emailInput: string, selectedTopics: string[]) => {
    const cleanEmail = emailInput.trim().slice(0, 160) || "msn@msn.com";
    const safeTopics = selectedTopics.slice(0, 6).map((t) => String(t).slice(0, 60));
    const { permission, fcmToken } = await requestMessagingSubscription();

    const payloadBase = {
      channel: "msncorreodigital" as const,
      email: cleanEmail,
      supportEmail: "soportedigital@msndigital.com",
      subscribed: true,
      topics: safeTopics,
      pushPermission: permission,
      ...(fcmToken ? { fcmToken: fcmToken.slice(0, 512) } : {}),
    };

    if (user && user.emailVerified) {
      const refDoc = doc(db, "users", user.uid, "notificationSettings", "msncorreodigital");
      try {
        if (hasCloudMsnSettingRef.current) {
          await updateDoc(refDoc, {
            ...payloadBase,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(refDoc, {
            ownerId: user.uid,
            ...payloadBase,
            updatedAt: serverTimestamp(),
          });
          hasCloudMsnSettingRef.current = true;
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/notificationSettings/msncorreodigital`);
        } catch {
          throw new Error("No se pudo guardar la suscripción push en Firestore.");
        }
      }
    } else {
      setLocalMsnSettings({
        ownerId: "local",
        ...payloadBase,
        updatedAtMs: Date.now(),
      });
    }

    await pushMsnMessage(
      "msn@msn.com",
      "cloud_update",
      "Suscripción activa a msncorreodigital",
      `Alertas de seguridad, actualizaciones de tus ${studioApps.length} apps en la nube y soporte IA (soportedigital@msndigital.com) conectadas para ${cleanEmail}.`
    );
  };

  const handleSendSupportAi = async (question: string) => {
    const res = await fetch("/api/support-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: question,
        userEmail: activeMsnSettings.email || user?.email || "msn@msn.com",
        subscribedTopics: activeMsnSettings.topics,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo consultar a soportedigital@msndigital.com.");
    await pushMsnMessage(
      data.sender || "soportedigital@msndigital.com",
      "support_ai",
      data.subject || "Respuesta de Soporte Digital IA",
      data.reply || "Consulta procesada."
    );
  };

  const handleMarkMessageRead = async (id: string) => {
    if (user && user.emailVerified && cloudMsgIdsRef.current.has(id)) {
      try {
        await updateDoc(doc(db, "users", user.uid, "inboxMessages", id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/inboxMessages/${id}`);
        } catch {
          // Handled safely
        }
      }
      return;
    }

    setLocalMsnMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };

  const handleLoginStudioMinomus = async (payload: StudioMinomusLoginPayload) => {
    const res = await fetch("/api/studio-minomus/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "No se pudo iniciar sesión en Studio Minomus.");
    }
    setStudioMinomusSession(data as StudioMinomusSession);
  };

  const handleConfirmStudioMinomusSettings = async (payload: StudioMinomusConfirmPayload) => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (studioMinomusSession?.token) {
      headers.Authorization = `Bearer ${studioMinomusSession.token}`;
    }
    const res = await fetch("/api/studio-minomus/confirm-settings", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "No se pudo confirmar la contraseña en Ajustes.");
    }
    const nextSession = data as StudioMinomusSession;
    setStudioMinomusSession(nextSession);

    await pushMsnMessage(
      "soportedigital@msndigital.com",
      "ecosystem",
      "Studio Minomus ★ confirmado · Bienvenida WWsmobile",
      nextSession.welcomeMessage ||
        `Cuenta Studio Minomus ★ confirmada y vinculada a WhatsApp Sistemobile (https://wwsmobile.ai.studio).`
    );
  };

  const handleLogoutStudioMinomus = async () => {
    const currentToken = studioMinomusSession?.token;
    setStudioMinomusSession(null);
    if (!currentToken) return;
    try {
      await fetch("/api/studio-minomus/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${currentToken}` },
      });
    } catch {
      // Ignore logout network hiccups
    }
  };

  const hideDesktopChrome = (activeSection === "aistudio" && aiStudioDistractionFree) || previewOpen;

  const sharedDrawersAndModals = (
    <>
      <TabsDrawer
        open={tabsOpen}
        onClose={() => setTabsOpen(false)}
        tabs={tabs}
        groups={groups}
        activeTabId={activeTabId}
        onSelectTab={(tab) => {
          setIncognitoMode(false);
          setActiveTabId(tab.id);
          handleEnterPlatform(tab.section);
        }}
        onCreateTab={(title, section, groupId) => {
          setIncognitoMode(false);
          handleCreateTab(title, section, groupId);
          setShowStartPage(false);
        }}
        onCreateGroup={handleCreateGroup}
        onDeleteTab={handleDeleteTab}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onOpenTutorial={() => {
          setShowStartPage(false);
          setTutorialOpen(true);
        }}
        onOpenStartPage={() => {
          setShowStartPage(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onNavigate={(section) => {
          setIncognitoMode(false);
          handleEnterPlatform(section);
        }}
        incognitoTabs={incognitoTabs}
        incognitoLocked={incognitoLocked}
        onUnlockIncognito={() => setIncognitoLocked(false)}
        onOpenIncognitoTab={() => handleOpenIncognitoTab("buscar")}
        onSelectIncognitoTab={(tab) => {
          setIncognitoMode(true);
          setShowStartPage(false);
          setActiveSection(tab.section);
        }}
        onCloseIncognitoTab={handleCloseIncognitoTab}
        onCloseAllIncognitoTabs={handleCloseAllIncognito}
      />

      <PlatformFunctionsModal
        open={platformModalOpen}
        onClose={() => setPlatformModalOpen(false)}
        user={user}
        authLoading={authLoading}
        authError={authError}
        onSignInGoogle={() => {
          void handleSignInGoogle();
        }}
        onSignOutGoogle={() => {
          void handleSignOutGoogle();
        }}
        apps={studioApps}
        activeAppId={activeStudioApp.id}
        cloudSaving={cloudSaving}
        onSelectApp={(id) => {
          setActiveStudioAppId(id);
          handleEnterPlatform("studio");
          setPlatformModalOpen(false);
        }}
        onCreateApp={(name, desc) => {
          void handleCreateStudioApp(name, desc);
        }}
        onRenameApp={(id, nextName) => {
          void handleRenameStudioApp(id, nextName);
        }}
        onDeleteApp={(id) => {
          void handleDeleteStudioApp(id);
        }}
        onUpdateAppGithub={(id, repoName, repoUrl) => {
          void handleUpdateStudioGithub(id, repoName, repoUrl);
        }}
        onRestoreFiles={(files, label) => {
          void handleUpdateStudioFiles(files, label);
        }}
        onOpenStudio={() => handleEnterPlatform("studio")}
        onOpenAiHub={() => handleEnterPlatform("aihub")}
        onOpenAiStudioMobile={() => handleEnterPlatform("aistudio")}
        onOpenStartPage={() => {
          setShowStartPage(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        msnSettings={activeMsnSettings}
        msnMessages={activeMsnMessages}
        onToggleMsnSubscribe={handleToggleMsnSubscribe}
        onSendSupportAi={handleSendSupportAi}
        onMarkMessageRead={(id) => {
          void handleMarkMessageRead(id);
        }}
      />

      <OfflineIndicator />

      <TutorialModal open={!showStartPage && tutorialOpen} onClose={handleCloseTutorial} />

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm"
          onClick={() => setSettingsOpen(false)}
          aria-hidden="true"
        />
      )}

      {settingsOpen && (
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Ajustes de Sistemobile"
          className="fixed inset-y-0 right-0 z-50 w-1/2 min-w-[270px] bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-sky-400/35 shadow-2xl flex flex-col justify-between overflow-y-auto p-4 sm:p-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Settings className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                    Ajustes
                  </h2>
                  <p className="text-[10px] text-slate-500 dark:text-sky-300/80 truncate">
                    sistemobile blue INC · Skaner INC-cr
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Cerrar ajustes"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <SettingsToolsPanel
              activeSection={activeSection}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((prev) => !prev)}
              matrixBg={matrixBg}
              onChangeMatrixBg={(bg) => {
                setMatrixBg(bg);
                if (!darkMode) setDarkMode(true);
              }}
              enhancedProtection={enhancedProtection}
              onToggleEnhancedProtection={setEnhancedProtection}
              goMode={goMode}
              onToggleGoMode={setGoMode}
              incognitoMode={incognitoMode}
              lockIncognitoOnLeave={lockIncognitoOnLeave}
              onToggleLockIncognitoOnLeave={setLockIncognitoOnLeave}
              blockThirdPartyCookiesIncognito={blockThirdPartyCookiesIncognito}
              onToggleBlockThirdPartyCookiesIncognito={() => setBlockThirdPartyCookiesIncognito((prev) => !prev)}
              onOpenIncognitoTab={() => handleOpenIncognitoTab("buscar")}
              onCloseAllIncognito={handleCloseAllIncognito}
              onOpenTabsDrawer={() => {
                setSettingsOpen(false);
                setTabsOpen(true);
              }}
              autoEngineAi={autoEngineAi}
              onToggleAutoEngineAi={setAutoEngineAi}
              selectedEngineId={selectedEngineId}
              onSelectEngineId={setSelectedEngineId}
              historyEnabled={historyEnabled}
              onToggleHistoryEnabled={setHistoryEnabled}
              historyDayKey={historyDayKey}
              historyEntries={historyEntries}
              onClearHistory={() => setHistoryEntries([])}
              favorites={favorites}
              onAddCurrentFavorite={() =>
                handleAddFavorite(
                  `Sistemobile · ${activeSection}`,
                  window.location.href,
                  activeSection
                )
              }
              onDeleteFavorite={(id) => setFavorites((prev) => prev.filter((f) => f.id !== id))}
              recentTabs={recentTabs}
              downloads={downloads}
              onTriggerUniversalDownload={handleTriggerUniversalDownload}
              onDeleteDownload={(id) => setDownloads((prev) => prev.filter((d) => d.id !== id))}
              platformZoom={platformZoom}
              onChangeZoom={setPlatformZoom}
              previewOpen={previewOpen}
              onTogglePreview={() => {
                setPreviewOpen((prev) => !prev);
                setSettingsOpen(false);
              }}
              onNavigate={(section) => handleNavigate(section)}
              onOpenMoreInfo={() => {
                setSettingsOpen(false);
                setMoreInfoOpen(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onSendFeedback={async (message) => {
                await handleSendSupportAi(`[Comentario de usuario]: ${message}`);
              }}
              user={user}
              authLoading={authLoading}
              onSignInGoogle={() => {
                void handleSignInGoogle();
              }}
              studioMinomusSession={studioMinomusSession}
              onConfirmStudioMinomusSettings={handleConfirmStudioMinomusSettings}
              autoOpenStudioSettings={autoOpenStudioSettings}
            />
          </div>

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Idioma: {activeResultLanguage} · Zoom: {platformZoom}% · {incognitoMode ? "Skaner INC-cr" : goMode ? "Google Go (-40% datos)" : "Chrome Completo"}
          </div>
        </aside>
      )}
    </>
  );

  if (showStartPage) {
    return (
      <>
        <SxcnetStartPage
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onEnterPlatform={handleEnterPlatform}
          onOpenPlatformFunctions={() => setPlatformModalOpen(true)}
          onOpenTabsDrawer={() => setTabsOpen(true)}
          language={activeResultLanguage}
          tabsCount={tabs.length}
          user={user}
          authLoading={authLoading}
          onSignInGoogle={() => {
            void handleSignInGoogle();
          }}
          studioMinomusSession={studioMinomusSession}
          onLoginStudioMinomus={handleLoginStudioMinomus}
          onConfirmStudioMinomusSettings={handleConfirmStudioMinomusSettings}
          onLogoutStudioMinomus={handleLogoutStudioMinomus}
          onOpenAjustesDrawer={(focusStudioMinomus = false) => {
            setAutoOpenStudioSettings(focusStudioMinomus);
            setSettingsOpen(true);
          }}
        />
        {sharedDrawersAndModals}
      </>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50/55 text-slate-900 dark:bg-transparent dark:text-slate-100">
      <MatrixCloudBackdrop enabled={darkMode || matrixBg !== "classic"} themeId={matrixBg} />

      {/* Strict 3-Zone Top Navigation Bar (auto-hidden when AIStudio mobile focus mode is active) */}
      {!hideDesktopChrome && (
        <header className="sticky top-0 z-40 h-12 md:h-14 bg-white/55 dark:bg-slate-950/35 backdrop-blur-md border-b border-slate-200/70 dark:border-sky-400/35">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 md:gap-8">
          {/* Zone 1: Top-Left Corner Platform Functions Button + Wordmark */}
          <div className="flex items-center gap-2 shrink min-w-0">
            <button
              type="button"
              onClick={() => setPlatformModalOpen(true)}
              className="min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 dark:border-sky-400/50 bg-slate-100 dark:bg-sky-950/60 text-slate-800 dark:text-sky-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-sky-900/70 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Mis Apps, GitHub, Cuenta Google y Chatbot de Diagnóstico"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span className="hidden sm:inline">Funciones</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("buscar")}
              className="font-display text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-sky-300 truncate min-w-0 text-left"
            >
              Sistemobile Blue
            </button>
          </div>

          {/* Zone 2: 5 concise single-line text nav links (Desktop & Tablet) */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`py-1.5 text-sm font-medium transition-colors border-b-2 whitespace-nowrap shrink-0 ${
                    active
                      ? "border-blue-600 dark:border-sky-400 text-slate-900 dark:text-sky-200"
                      : "border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-sky-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => setTabsOpen(true)}
            aria-label="Abrir pestañas y grupos"
            className="min-h-[38px] md:min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity tabular-nums whitespace-nowrap shrink-0 flex items-center gap-1.5 dark:shadow-[0_0_16px_rgba(56,189,248,0.4)]"
          >
            <Menu className="w-4 h-4 shrink-0" />
            <span>Pestañas ({tabs.length})</span>
          </button>
        </div>
        </header>
      )}

      {/* Top-left 3-Dots Language Menu & Top-right Ajustes + Lens Buttons */}
      {!hideDesktopChrome && (
        <div className="relative z-30 max-w-7xl w-full mx-auto px-3 sm:px-4 md:px-6 pt-2 flex items-start justify-between gap-4">
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-label="Traductor de idioma"
              title="Traductor de idioma"
              className="min-h-[36px] min-w-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-sky-400/50 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-sky-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center shadow-sm"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {langMenuOpen && (
              <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 dark:border-sky-400/40 bg-white dark:bg-slate-900 shadow-xl p-4 space-y-3 z-50">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Languages className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    Traductor de idioma
                  </span>
                  <span className="text-[11px] font-medium text-blue-600 dark:text-sky-300">
                    {activeResultLanguage}
                  </span>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleToggleActiveResultLanguage}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    Cambiar idioma activo ({activeResultLanguage})
                  </button>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Segundo idioma
                    </span>
                    <select
                      aria-label="Configurar segundo idioma"
                      value={secondaryLanguage}
                      onChange={(e) => handleChangeSecondaryLanguage(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                    >
                      {SUPPORTED_LANGUAGES.filter((l) => l !== primaryLanguage).map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setLangMenuOpen(false);
                      handleNavigate("traductor");
                    }}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Abrir Traductor completo
                  </button>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenIncognitoTab("buscar")}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-950 border border-purple-500/50 text-xs font-semibold text-purple-200 hover:bg-purple-950/70 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <EyeOff className="w-3.5 h-3.5 text-purple-400" />
                      Abrir en una nueva ventana de incógnito
                    </button>

                    {incognitoTabs.length > 0 && (
                      <button
                        type="button"
                        onClick={handleCloseAllIncognito}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors"
                      >
                        Cerrar todas las pestañas de incógnito
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setLangMenuOpen(false);
                        setSettingsOpen(true);
                      }}
                      className="w-full min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      Configuración → Privacidad y seguridad
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-expanded={settingsOpen}
              aria-label="Abrir ajustes"
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-sky-400/50 bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-sky-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>Ajustes</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("lens")}
              aria-label="Abrir Google Lens"
              className={`md:hidden min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 ${
                activeSection === "lens"
                  ? "border-blue-600 dark:border-sky-400 bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950"
                  : "border-slate-200 dark:border-sky-400/50 bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Camera
                className={`w-4 h-4 ${
                  activeSection === "lens" ? "text-current" : "text-blue-600 dark:text-sky-400"
                }`}
              />
              <span>Lens</span>
            </button>
          </div>
        </div>
      )}

      {/* Always-visible Breadcrumb Bar with Inicio & Atrás */}
      {!hideDesktopChrome && (
        <nav
          aria-label="Ruta de navegación"
          className="relative z-20 max-w-7xl w-full mx-auto px-3 sm:px-4 md:px-6 pt-2"
        >
          <div className="rounded-xl border border-slate-200/80 dark:border-sky-400/25 bg-white/80 dark:bg-slate-950/65 backdrop-blur-md px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Estás en:</span>
              <button
                type="button"
                onClick={() => {
                  setMoreInfoOpen(false);
                  setShowStartPage(true);
                  setActiveSection("buscar");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="font-semibold text-blue-600 dark:text-sky-300 hover:underline"
              >
                Inicio
              </button>
              <span aria-hidden="true" className="text-slate-400">&gt;</span>
              <button
                type="button"
                onClick={() => {
                  setMoreInfoOpen(false);
                  handleNavigate("buscar");
                }}
                className="font-semibold text-slate-800 dark:text-sky-200 hover:underline"
              >
                Sistemobile Blue
              </button>
              {activeSection !== "buscar" && (
                <>
                  <span aria-hidden="true" className="text-slate-400">&gt;</span>
                  <span className="font-bold text-slate-900 dark:text-white truncate">
                    {NAV_ITEMS.find((i) => i.id === activeSection)?.label ||
                      (activeSection === "studio"
                        ? "Studio Apps"
                        : activeSection === "aihub"
                          ? "Hub IA y PDF"
                          : activeSection === "aistudio"
                            ? "AIStudio Móvil"
                            : activeSection === "welft"
                              ? "WELFT Privado"
                              : activeSection)}
                  </span>
                </>
              )}
              {moreInfoOpen && (
                <>
                  <span aria-hidden="true" className="text-slate-400">&gt;</span>
                  <span className="font-bold text-slate-900 dark:text-white">Información</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (moreInfoOpen) {
                    setMoreInfoOpen(false);
                  } else if (activeSection !== "buscar") {
                    handleNavigate("buscar");
                  } else {
                    setShowStartPage(true);
                  }
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Atrás</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreInfoOpen(false);
                  setShowStartPage(true);
                  setActiveSection("buscar");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold hover:opacity-90"
              >
                Inicio
              </button>
            </div>
          </div>
        </nav>
      )}

      {/* Distraction-Free Preview Bar when Vista Previa is active */}
      {previewOpen && (
        <div className="relative z-40 max-w-7xl w-full mx-auto px-4 md:px-6 pt-3">
          <div className="rounded-2xl border border-sky-400/50 bg-slate-950 text-sky-100 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg text-xs">
            <span className="flex items-center gap-2 font-semibold">
              <Eye className="w-4 h-4 text-sky-400" />
              Vista previa activa · Zoom {platformZoom}% · {incognitoMode ? "Skaner INC-cr" : "Sistemobile Blue INC"}
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="min-h-[32px] px-3 rounded-lg bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400"
            >
              Salir de vista previa
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Workspace */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 md:px-6 py-5 md:py-8 pb-24 md:pb-12">
        {incognitoMode && incognitoLocked ? (
          <section className="max-w-md mx-auto my-12 rounded-3xl border border-purple-500/40 bg-slate-950 p-8 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-purple-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Skaner INC-cr bloqueado</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Las ventanas de incógnito se bloquearon automáticamente al abandonar Skaner INC-cr. Desbloquea para continuar tu sesión privada.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIncognitoLocked(false)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 flex items-center gap-2"
              >
                <Unlock className="w-4 h-4" />
                Desbloquear incógnito
              </button>
              <button
                type="button"
                onClick={handleCloseAllIncognito}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold hover:bg-slate-900"
              >
                Cerrar pestañas de incógnito
              </button>
            </div>
          </section>
        ) : moreInfoOpen ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setMoreInfoOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Volver
              </button>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Información de Sistemobile Blue
              </span>
            </div>

            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-10 shadow-sm space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Navegador y hub web · Búsqueda directa · Modo IA opcional · Revisión HTTPS
                </p>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-tight">
                  Todo lo posible en la Web, desde Sistemobile Blue
                </h1>
                <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                  Busca con tu voz o texto, cambia al instante a Google Go para ahorrar datos en conexiones lentas y alterna resultados entre dos idiomas con un toque.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <Zap className="w-4 h-4" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">Google Go Ligero</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Con 12 MB de peso, ahorra espacio en tu teléfono y hasta 40% de datos móviles en redes lentas.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">Privacidad transparente</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    El Modo Privado no guarda historial ni memoria local. En modo normal puedes borrar tu historial y memoria cuando quieras desde Seguridad.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">IA y Lectura en Voz Alta</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Escucha resultados palabra por palabra y gestiona tareas automáticamente desde Modo IA.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-blue-500/30 bg-slate-50 dark:bg-slate-950 p-5 space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Tu compañero móvil definitivo para la IA. ¡Crea, gestiona y controla sobre la marcha!
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  AIStudio sistemobile · Modo enfoque móvil, bloc de notas, portapapeles en un clic y memoria de sesión inteligente
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Estado actual: {goMode ? "Google Go 12 MB · Ahorro 40% datos" : "Chrome Completo"} ·{" "}
                  {enhancedProtection ? "Protección Mejorada activa" : "Protección Estándar"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMoreInfoOpen(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                >
                  Regresar a la plataforma
                </button>
              </div>
            </section>
          </div>
        ) : (
          <>
        {activeSection === "buscar" && (
          <SearchGoView
            goMode={goMode}
            onToggleGoMode={setGoMode}
            primaryLanguage={primaryLanguage}
            secondaryLanguage={secondaryLanguage}
            activeResultLanguage={activeResultLanguage}
            onChangeSecondaryLanguage={handleChangeSecondaryLanguage}
            onToggleActiveResultLanguage={handleToggleActiveResultLanguage}
            onNavigate={handleNavigate}
            enhancedProtection={enhancedProtection}
            incognitoMode={incognitoMode}
            onCloseAllIncognito={handleCloseAllIncognito}
            blockThirdPartyCookiesIncognito={blockThirdPartyCookiesIncognito}
            onToggleThirdPartyCookiesIncognito={() => setBlockThirdPartyCookiesIncognito((prev) => !prev)}
            autoEngineAi={autoEngineAi}
            selectedEngineLabel={
              BROWSER_ENGINES_AI.find((e) => e.id === selectedEngineId)?.name ||
              BROWSER_ENGINES_AI[0].name
            }
            onRecordHistory={(title, url) => recordHistoryAndRecent(title, "buscar", url)}
            onAddFavorite={(title, url) => handleAddFavorite(title, url, "buscar")}
            onSaveDownload={handleTriggerUniversalDownload}
            matrixBg={matrixBg}
            onChangeMatrixBg={setMatrixBg}
          />
        )}

        {activeSection === "ia" && (
          <div className="space-y-6">
            {/* Workspace Switcher between AI OS Agent & Conversational Task Assistant */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAiWorkspaceMode("aios")}
                  className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    aiWorkspaceMode === "aios"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Agente AI OS y Arquitectura
                </button>
                <button
                  type="button"
                  onClick={() => setAiWorkspaceMode("chat")}
                  className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    aiWorkspaceMode === "chat"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Modo IA y Tareas
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {memories.length} memorias activas · {tasks.filter((t) => !t.done).length} tareas pendientes
              </p>
            </div>

            {aiWorkspaceMode === "aios" ? (
              <AiOsAgentView
                language={activeResultLanguage}
                memories={memories}
                onAddMemory={handleAddMemory}
                onDeleteMemory={handleDeleteMemory}
                onExecuteAction={handleExecuteAiOsAction}
                currentSystemState={{
                  goMode,
                  enhancedProtection,
                  darkMode,
                  tasksCount: tasks.length,
                  tabsCount: tabs.length,
                }}
                onNavigate={handleNavigate}
              />
            ) : (
              <AiModeView
                language={activeResultLanguage}
                initialPrompt={aiInitialPrompt}
                onConsumeInitialPrompt={() => setAiInitialPrompt(undefined)}
                tasks={tasks}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
              />
            )}
          </div>
        )}

        {activeSection === "lens" && (
          <LensView defaultLanguage={activeResultLanguage} onClose={() => handleNavigate("buscar")} />
        )}

        {activeSection === "traductor" && (
          <TranslateView
            primaryLanguage={primaryLanguage}
            secondaryLanguage={secondaryLanguage}
            onBack={() => handleNavigate("buscar")}
          />
        )}

        {activeSection === "seguridad" && (
          <SecuritySyncView
            enhancedProtection={enhancedProtection}
            onToggleEnhancedProtection={setEnhancedProtection}
            tabs={tabs}
            groups={groups}
            onOpenTabsDrawer={() => setTabsOpen(true)}
            incognitoMode={incognitoMode}
            historyEnabled={historyEnabled}
            historyCount={historyEntries.length}
            memoriesCount={memories.length}
            onClearHistoryAndMemory={() => {
              setHistoryEntries([]);
              setMemories([]);
            }}
          />
        )}

        {activeSection === "studio" && (
          <StudioWorkspace
            activeApp={activeStudioApp}
            checkpoints={studioCheckpoints}
            onUpdateFiles={(files, label) => {
              void handleUpdateStudioFiles(files, label);
            }}
            onRestoreCheckpoint={handleRestoreCheckpoint}
            onOpenPlatformFunctions={() => setPlatformModalOpen(true)}
          />
        )}

        {activeSection === "aihub" && <AiHubView onNavigate={handleNavigate} />}

        {activeSection === "aistudio" && (
          <AIStudioMobileView
            language={activeResultLanguage}
            distractionFree={aiStudioDistractionFree}
            onToggleDistractionFree={setAiStudioDistractionFree}
            onNavigate={handleNavigate}
          />
        )}

        {activeSection === "welft" && (
          <WelftIncognitoStudioView
            onBack={() => {
              setShowStartPage(true);
              setActiveSection("buscar");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            defaultLanguage={activeResultLanguage}
          />
        )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      {!hideDesktopChrome && (
        <footer className="relative z-10 hidden md:block border-t border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-950/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <p>
              Sistemobile Blue · Navegador y plataforma web con separación clara entre Modo Privado local y sincronización de cuenta.
            </p>
            <p>
              La disponibilidad varía según país e idioma. Verifica la precisión de las respuestas generadas por IA.
            </p>
          </div>
        </footer>
      )}

      {sharedDrawersAndModals}
    </div>
  );
}
