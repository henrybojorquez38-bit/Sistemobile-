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
import { Camera, Languages, LayoutGrid, Search, ShieldCheck, Sparkles } from "lucide-react";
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
import { StudioWorkspace } from "./components/StudioWorkspace";
import { SxcnetStartPage } from "./components/SxcnetStartPage";
import { TabsDrawer } from "./components/TabsDrawer";
import { TranslateView } from "./components/TranslateView";
import { TutorialModal } from "./components/TutorialModal";
import { WelftIncognitoStudioView } from "./components/WelftIncognitoStudioView";
import { STARTER_STUDIO_FILES } from "./data/starterProject";
import {
  INITIAL_ADDRESSES,
  INITIAL_CARDS,
  INITIAL_PASSWORDS,
  INITIAL_TABS,
  INITIAL_TAB_GROUPS,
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
  AutofillAddress,
  AutofillCard,
  BrowserTab,
  MsnInboxMessage,
  MsnNotificationSettings,
  NavSection,
  OsTask,
  SavedPassword,
  TabGroup,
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
  const [goMode, setGoMode] = useLocalStorageState<boolean>("sm_go_mode", false);
  const [enhancedProtection, setEnhancedProtection] = useLocalStorageState<boolean>("sm_enhanced_sec", true);

  const primaryLanguage = "Español";
  const [secondaryLanguage, setSecondaryLanguage] = useLocalStorageState<string>("sm_second_lang", "Inglés");
  const [activeResultLanguage, setActiveResultLanguage] = useState<string>("Español");

  const [tabs, setTabs] = useLocalStorageState<BrowserTab[]>("sm_tabs", INITIAL_TABS);
  const [groups, setGroups] = useLocalStorageState<TabGroup[]>("sm_groups", INITIAL_TAB_GROUPS);
  const [activeTabId, setActiveTabId] = useState<string>(INITIAL_TABS[0].id);

  const [passwords, setPasswords] = useLocalStorageState<SavedPassword[]>("sm_passwords", INITIAL_PASSWORDS);
  const [addresses, setAddresses] = useLocalStorageState<AutofillAddress[]>("sm_addresses", INITIAL_ADDRESSES);
  const [cards] = useLocalStorageState<AutofillCard[]>("sm_cards", INITIAL_CARDS);

  const [tasks, setTasks] = useLocalStorageState<OsTask[]>("sm_tasks", [
    {
      id: "task-1",
      title: "Revisar contraseñas débiles en Verificación de Seguridad",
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

  const handleNavigate = (section: NavSection, initialPrompt?: string) => {
    if (section === "ia" && initialPrompt) {
      setAiWorkspaceMode("chat");
      setAiInitialPrompt(initialPrompt);
    }
    setActiveSection(section);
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

  const handleAddPassword = (entry: Omit<SavedPassword, "id" | "updatedAt">) => {
    setPasswords((prev) => [
      {
        ...entry,
        id: `pw-${Date.now()}`,
        updatedAt: "Recién guardada",
      },
      ...prev,
    ]);
  };

  const handleDeletePassword = (id: string) => {
    setPasswords((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddAddress = (addr: Omit<AutofillAddress, "id">) => {
    setAddresses((prev) => [...prev, { ...addr, id: `addr-${Date.now()}` }]);
  };

  const hideDesktopChrome = activeSection === "aistudio" && aiStudioDistractionFree;

  const sharedDrawersAndModals = (
    <>
      <TabsDrawer
        open={tabsOpen}
        onClose={() => setTabsOpen(false)}
        tabs={tabs}
        groups={groups}
        activeTabId={activeTabId}
        onSelectTab={(tab) => {
          setActiveTabId(tab.id);
          handleEnterPlatform(tab.section);
        }}
        onCreateTab={(title, section, groupId) => {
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
        />
        {sharedDrawersAndModals}
      </>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#020617] dark:text-slate-100">
      <MatrixCloudBackdrop enabled={darkMode} />

      {/* Strict 3-Zone Top Navigation Bar (auto-hidden when AIStudio mobile focus mode is active) */}
      {!hideDesktopChrome && (
        <header className="sticky top-0 z-40 h-12 md:h-14 bg-white/90 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200 dark:border-sky-400/35">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Top-Left Corner Platform Functions Button + Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPlatformModalOpen(true)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-sky-400/50 bg-slate-100 dark:bg-sky-950/60 text-slate-800 dark:text-sky-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-sky-900/70 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Mis Apps, GitHub, Cuenta Google y Chatbot de Diagnóstico"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>Funciones</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("buscar")}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-sky-300 whitespace-nowrap shrink-0 text-left"
            >
              Sistemobile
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
            className="min-h-[38px] md:min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity tabular-nums whitespace-nowrap shrink-0 dark:shadow-[0_0_16px_rgba(56,189,248,0.4)]"
          >
            Pestañas ({tabs.length})
          </button>
        </div>
        </header>
      )}

      {/* Main Responsive Workspace */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-6 md:py-8 pb-24 md:pb-12">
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

        {activeSection === "lens" && <LensView defaultLanguage={activeResultLanguage} />}

        {activeSection === "traductor" && (
          <TranslateView primaryLanguage={primaryLanguage} secondaryLanguage={secondaryLanguage} />
        )}

        {activeSection === "seguridad" && (
          <SecuritySyncView
            enhancedProtection={enhancedProtection}
            onToggleEnhancedProtection={setEnhancedProtection}
            passwords={passwords}
            onAddPassword={handleAddPassword}
            onDeletePassword={handleDeletePassword}
            addresses={addresses}
            cards={cards}
            onAddAddress={handleAddAddress}
            tabs={tabs}
            groups={groups}
            onOpenTabsDrawer={() => setTabsOpen(true)}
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
      </main>

      {/* Quiet Footer */}
      {!hideDesktopChrome && (
        <footer className="relative z-10 hidden md:block border-t border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-950/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <p>
              Sistemobile · Navegador y AI OS para Android con cifrado de extremo a extremo y sincronización en la nube.
            </p>
            <p>
              La disponibilidad varía según país e idioma. Verifica la precisión de las respuestas generadas por IA.
            </p>
          </div>
        </footer>
      )}

      {/* Mobile Fixed Thumb-Zone Bottom Navigation (hidden in aistudio so native AIStudio bottom bar takes over cleanly) */}
      {activeSection !== "aistudio" && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md border-t border-slate-200 dark:border-sky-400/35 grid grid-cols-5 items-center"
          aria-label="Navegación móvil"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? "text-blue-600 dark:text-sky-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {sharedDrawersAndModals}
    </div>
  );
}
