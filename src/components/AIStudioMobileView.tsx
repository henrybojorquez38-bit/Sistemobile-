import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bot,
  Check,
  ClipboardPaste,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  History,
  Link2,
  Loader2,
  MessageSquare,
  NotebookPen,
  Plus,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  AiStudioChatMessage,
  AiStudioChatSession,
  AiStudioModelOption,
  AiStudioPromptNote,
  NavSection,
} from "../types";

interface AIStudioMobileViewProps {
  language: string;
  distractionFree: boolean;
  onToggleDistractionFree: (next: boolean) => void;
  onNavigate: (section: NavSection) => void;
}

type CompanionTab = "chat" | "models" | "recent" | "notes";

const MODEL_LIBRARY: AiStudioModelOption[] = [
  {
    id: "gemini-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "Google Gemini",
    engineModel: "gemini-4-hydrogen",
    contextWindow: "1M tokens",
    specialty: "Razonamiento multimodal avanzado, código y búsqueda web en vivo.",
    defaultSystemHint: "Eres Gemini en AIStudio móvil. Prioriza respuestas claras, código verificable y precisión técnica.",
  },
  {
    id: "gemini-flash-lite",
    name: "Gemini 3.1 Flash Lite",
    provider: "Google Gemini",
    engineModel: "gemini-3.1-flash-lite",
    contextWindow: "1M tokens",
    specialty: "Baja latencia y máximo rendimiento móvil para iterar indicaciones rápido.",
    defaultSystemHint: "Responde de forma ágil, breve y directa optimizada para lectura en teléfono Android.",
  },
  {
    id: "copilot-mobile",
    name: "Copilot Code Studio",
    provider: "GitHub Copilot",
    engineModel: "gemini-4-hydrogen",
    contextWindow: "256K tokens",
    specialty: "Perfil optimizado para refactorización, TypeScript, Android Kotlin y PRs de GitHub.",
    defaultSystemHint: "Actúa como asistente de ingeniería estilo Copilot: entrega código limpio, tipado estricto y casos límite.",
  },
  {
    id: "grok-xai",
    name: "Grok xAI Analítico",
    provider: "xAI Grok",
    engineModel: "gemini-4-hydrogen",
    contextWindow: "128K tokens",
    specialty: "Síntesis directa en tiempo real, depuración sin rodeos y análisis de tendencias.",
    defaultSystemHint: "Adopta un estilo analítico directo, crítico y actualizado con datos recientes sin relleno innecesario.",
  },
  {
    id: "muse-meta",
    name: "Muse Meta AI Creativo",
    provider: "Meta AI Muse",
    engineModel: "gemini-4-hydrogen",
    contextWindow: "128K tokens",
    specialty: "Diseño de flujos creativos, guiones de producto, prompts visuales e ideación.",
    defaultSystemHint: "Actúa como estudio creativo multimodal: propone variantes originales, estructura narrativa e ideas accionables.",
  },
  {
    id: "chatbot-api",
    name: "Chatbot API Universal",
    provider: "Chatbot API",
    engineModel: "gemini-3.1-flash-lite",
    contextWindow: "128K tokens",
    specialty: "Banco de pruebas para esquemas JSON, webhooks, endpoints REST y asistentes de soporte.",
    defaultSystemHint: "Responde como servicio API predecible. Cuando se solicite JSON o especificación técnica, respeta el esquema al detalle.",
  },
];

const INITIAL_NOTES: AiStudioPromptNote[] = [
  {
    id: "note_android_review",
    title: "Revisor de arquitectura Android",
    kind: "system",
    content:
      "Eres un ingeniero senior Android y web móvil. Analiza el código o prompt buscando cuellos de botella de rendimiento, legibilidad táctil y manejo de errores, respondiendo en Español con pasos concretos.",
    updatedAt: "Plantilla inicial",
  },
  {
    id: "note_api_payload",
    title: "Diseño rápido de endpoint REST",
    kind: "prompt",
    content:
      "Diseña el contrato JSON, códigos de estado HTTP y validación de entrada para un endpoint móvil resiliente con soporte offline.",
    updatedAt: "Plantilla inicial",
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function createChatSession(modelId = "gemini-hydrogen"): AiStudioChatSession {
  const shortId = Math.random().toString(36).slice(2, 8);
  const now = new Date();
  return {
    id: `ais_${Date.now()}_${shortId}`,
    title: "Nueva sesión móvil AIStudio",
    sessionUrl: `https://aistudio.sistemobile.app/chat/${shortId}`,
    modelId,
    systemInstruction: "",
    temperature: 0.7,
    useSearch: true,
    messages: [],
    updatedAt: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    updatedAtMs: now.getTime(),
  };
}

export function AIStudioMobileView({
  language,
  distractionFree,
  onToggleDistractionFree,
  onNavigate,
}: AIStudioMobileViewProps) {
  const [activeTab, setActiveTab] = useState<CompanionTab>(() =>
    readLocal<CompanionTab>("sm_aistudio_active_tab", "chat")
  );
  const [chats, setChats] = useState<AiStudioChatSession[]>(() => {
    const saved = readLocal<AiStudioChatSession[]>("sm_aistudio_chats", []);
    return saved.length > 0 ? saved : [createChatSession()];
  });
  const [activeChatId, setActiveChatId] = useState<string>(() =>
    readLocal<string>("sm_aistudio_active_chat_id", "")
  );
  const [notes, setNotes] = useState<AiStudioPromptNote[]>(() =>
    readLocal<AiStudioPromptNote[]>("sm_aistudio_notes", INITIAL_NOTES)
  );

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || chats[0],
    [chats, activeChatId]
  );

  const activeModel = useMemo(
    () => MODEL_LIBRARY.find((m) => m.id === activeChat.modelId) || MODEL_LIBRARY[0],
    [activeChat.modelId]
  );

  // Composer & Clipboard injection state
  const [promptInput, setPromptInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [showSystemBanner, setShowSystemBanner] = useState(false);
  const [recentFilter, setRecentFilter] = useState("");

  // Prompt & Notes Hub form state
  const [noteTitle, setNoteTitle] = useState("");
  const [noteKind, setNoteKind] = useState<AiStudioPromptNote["kind"]>("prompt");
  const [noteContent, setNoteContent] = useState("");

  // System Instruction Builder state
  const [sysRole, setSysRole] = useState("Desarrollador Full-Stack y Android");
  const [sysTone, setSysTone] = useState("Directo, técnico y estructurado");
  const [sysFormat, setSysFormat] = useState("Bloques de código limpios y pasos claros");
  const [sysLanguageRule, setSysLanguageRule] = useState(true);
  const [sysConciseRule, setSysConciseRule] = useState(true);
  const [sysExtraRules, setSysExtraRules] = useState("");
  const [sysAppliedNotice, setSysAppliedNotice] = useState<string | null>(null);

  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aistudio_active_tab", JSON.stringify(activeTab));
    } catch {
      // Ignore quota
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aistudio_chats", JSON.stringify(chats));
    } catch {
      // Ignore quota
    }
  }, [chats]);

  useEffect(() => {
    if (!activeChat?.id) return;
    try {
      window.localStorage.setItem("sm_aistudio_active_chat_id", JSON.stringify(activeChat.id));
    } catch {
      // Ignore quota
    }
  }, [activeChat?.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aistudio_notes", JSON.stringify(notes));
    } catch {
      // Ignore quota
    }
  }, [notes]);

  const compiledSystemInstruction = useMemo(() => {
    const rules: string[] = [];
    if (sysLanguageRule) rules.push(`Responde siempre en ${language} salvo que el código requiera identificadores en inglés.`);
    if (sysConciseRule) rules.push("Evita introducciones largas; ve directo a la solución optimizada para móvil.");
    if (sysExtraRules.trim()) rules.push(sysExtraRules.trim());

    return [
      `Rol principal: ${sysRole}.`,
      `Tono y estilo: ${sysTone}.`,
      `Formato de salida esperado: ${sysFormat}.`,
      rules.length > 0 ? `Reglas operativas:\n- ${rules.join("\n- ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }, [sysRole, sysTone, sysFormat, sysLanguageRule, sysConciseRule, sysExtraRules, language]);

  const updateActiveChat = (updater: (chat: AiStudioChatSession) => AiStudioChatSession) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== activeChat.id) return c;
        return updater(c);
      })
    );
  };

  const handleCreateNewChat = () => {
    const fresh = createChatSession(activeChat.modelId);
    setChats((prev) => [fresh, ...prev].slice(0, 30));
    setActiveChatId(fresh.id);
    setActiveTab("chat");
    setError(null);
  };

  const handlePasteFromClipboard = async (target: "composer" | "note") => {
    setClipboardNotice(null);
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
      setClipboardNotice("Tu navegador bloquea la lectura directa del portapapeles; usa Ctrl+V o Mantener pulsado > Pegar.");
      promptTextareaRef.current?.focus();
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardNotice("El portapapeles está vacío en este momento.");
        return;
      }
      if (target === "composer") {
        setPromptInput((prev) => (prev.trim() ? `${prev.trim()}\n\n${text}` : text));
        setClipboardNotice(`Inyectado desde portapapeles (${text.length} caracteres).`);
        promptTextareaRef.current?.focus();
      } else {
        setNoteContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${text}` : text));
        setClipboardNotice(`Contenido pegado en el bloc de notas (${text.length} caracteres).`);
      }
    } catch {
      setClipboardNotice("Permite el acceso al portapapeles o pega directamente en el cuadro de texto.");
      promptTextareaRef.current?.focus();
    }
  };

  const handleSendPrompt = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed || sending) return;

    const userMsg: AiStudioChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...activeChat.messages, userMsg];
    const autoTitle =
      activeChat.messages.length === 0 ? trimmed.slice(0, 48) + (trimmed.length > 48 ? "…" : "") : activeChat.title;
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    updateActiveChat((c) => ({
      ...c,
      title: autoTitle,
      messages: nextMessages,
      updatedAt: nowTime,
      updatedAtMs: Date.now(),
    }));

    setPromptInput("");
    setSending(true);
    setError(null);

    try {
      const effectiveSystem = [activeModel.defaultSystemHint, activeChat.systemInstruction.trim()]
        .filter(Boolean)
        .join("\n\n");

      const res = await fetch("/api/aistudio/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          systemInstruction: effectiveSystem,
          engineModel: activeModel.engineModel,
          modelLabel: activeModel.name,
          providerLabel: activeModel.provider,
          temperature: activeChat.temperature,
          useSearch: activeChat.useSearch,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo obtener respuesta en AIStudio.");

      const modelMsg: AiStudioChatMessage = {
        id: `msg_${Date.now()}_m`,
        role: "model",
        content: String(data.reply || ""),
        sources: Array.isArray(data.sources) ? data.sources : [],
        latencyMs: typeof data.latencyMs === "number" ? data.latencyMs : undefined,
        modelName: activeModel.name,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      updateActiveChat((c) => ({
        ...c,
        messages: [...nextMessages, modelMsg],
        updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        updatedAtMs: Date.now(),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de conexión con AIStudio.");
    } finally {
      setSending(false);
    }
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    const entry: AiStudioPromptNote = {
      id: `note_${Date.now()}`,
      title: noteTitle.trim() || "Indicación guardada",
      kind: noteKind,
      content: noteContent.trim(),
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setNotes((prev) => [entry, ...prev]);
    setNoteTitle("");
    setNoteContent("");
  };

  const handleApplySystemInstruction = (instructionText: string, sourceLabel: string) => {
    updateActiveChat((c) => ({
      ...c,
      systemInstruction: instructionText,
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      updatedAtMs: Date.now(),
    }));
    setSysAppliedNotice(`Instrucción del sistema aplicada (${sourceLabel}).`);
    window.setTimeout(() => setSysAppliedNotice(null), 2600);
  };

  const handleCopyText = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(id);
      window.setTimeout(() => setCopiedMsgId(null), 1600);
    } catch {
      setCopiedMsgId(null);
    }
  };

  const filteredRecentChats = useMemo(() => {
    const term = recentFilter.trim().toLowerCase();
    return [...chats]
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .filter((c) => {
        if (!term) return true;
        return (
          c.title.toLowerCase().includes(term) ||
          c.sessionUrl.toLowerCase().includes(term) ||
          c.messages.some((m) => m.content.toLowerCase().includes(term))
        );
      });
  }, [chats, recentFilter]);

  return (
    <div className="space-y-5 pb-20 md:pb-4">
      {/* Compact Mobile-Optimized Companion Top Bar */}
      <section className="rounded-3xl border border-slate-200 dark:border-sky-400/35 bg-white dark:bg-slate-900 p-4 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                onToggleDistractionFree(false);
                onNavigate("buscar");
              }}
              aria-label="Volver al navegador Sistemobile"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-600 dark:text-sky-400 truncate">
                AIStudio sistemobile · {activeModel.provider} · {activeModel.name}
              </p>
              <h1 className="text-lg md:text-2xl font-bold text-slate-900 dark:text-white truncate text-balance">
                Tu compañero móvil definitivo para la IA
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleDistractionFree(!distractionFree)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                distractionFree
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 dark:border-sky-400/40 text-slate-700 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              title="Ocultar barras laterales y encabezados de escritorio"
            >
              {distractionFree ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {distractionFree ? "Modo Enfoque activo" : "Modo Enfoque móvil"}
            </button>

            <button
              type="button"
              onClick={handleCreateNewChat}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Nuevo chat
            </button>
          </div>
        </div>

        {/* Smart Session Memory & URL Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Link2 className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="text-slate-500 dark:text-slate-400 shrink-0">Sesión guardada:</span>
            <input
              type="text"
              aria-label="URL de la sesión activa de AIStudio"
              value={activeChat.sessionUrl}
              onChange={(e) => {
                const nextUrl = e.target.value;
                updateActiveChat((c) => ({ ...c, sessionUrl: nextUrl }));
              }}
              className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-slate-700 dark:text-sky-200 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="hidden md:flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0">
            {[
              { id: "chat", label: "Chat activo", icon: MessageSquare },
              { id: "models", label: "Modelos", icon: Cpu },
              { id: "recent", label: `Recientes (${chats.length})`, icon: History },
              { id: "notes", label: `Notas e Inst. (${notes.length})`, icon: NotebookPen },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as CompanionTab)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? "bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {sysAppliedNotice && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {sysAppliedNotice}
        </div>
      )}

      {/* TAB 1: ACTIVE CHAT + 1-CLICK CLIPBOARD INJECTION */}
      {activeTab === "chat" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-4 md:p-6 space-y-4">
            {/* Active System Instruction Toggle Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{activeChat.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {activeModel.name} · Temp {activeChat.temperature.toFixed(1)} ·{" "}
                  {activeChat.useSearch ? "Búsqueda web activa" : "Solo contexto local"} · {activeChat.messages.length} mensajes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSystemBanner((prev) => !prev)}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-sky-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {activeChat.systemInstruction.trim() ? "Instrucción activa" : "Definir sistema"}
              </button>
            </div>

            {showSystemBanner && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="aistudio-inline-system" className="text-xs font-semibold text-slate-800 dark:text-sky-200">
                    Instrucción del sistema para este chat
                  </label>
                  <button
                    type="button"
                    onClick={() => setActiveTab("notes")}
                    className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                  >
                    Abrir Creador avanzado
                  </button>
                </div>
                <textarea
                  id="aistudio-inline-system"
                  rows={3}
                  value={activeChat.systemInstruction}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateActiveChat((c) => ({ ...c, systemInstruction: val }));
                  }}
                  placeholder="Ej. Eres un arquitecto Android experto. Responde con código Kotlin conciso y manejo de errores..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
            )}

            {/* Message Feed */}
            <div className="space-y-4 min-h-[260px] max-h-[520px] overflow-y-auto pr-1">
              {activeChat.messages.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-sky-950/60 border border-blue-200 dark:border-sky-400/30 flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6 text-blue-600 dark:text-sky-400" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      ¡Crea, gestiona y controla sobre la marcha!
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Escribe tu indicación abajo, pega contexto extenso desde el portapapeles con un toque o inserta una plantilla desde tu Centro de notas.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      "Optimiza este código Kotlin para Jetpack Compose en pantallas pequeñas",
                      "Genera un esquema JSON para gestionar respuestas de API móvil",
                      "Compara estrategias de caché offline en PWA para Android",
                    ].map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => setPromptInput(starter)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeChat.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-4 space-y-2 ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white ml-6 md:ml-12"
                        : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 mr-2 md:mr-8"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] opacity-80 tabular-nums">
                      <span className="font-semibold">
                        {msg.role === "user" ? "Tú" : msg.modelName || activeModel.name}
                      </span>
                      <div className="flex items-center gap-2">
                        {msg.latencyMs && <span className="font-mono">{msg.latencyMs} ms</span>}
                        <span>{msg.timestamp}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(msg.id, msg.content)}
                          aria-label="Copiar mensaje"
                          className="p-1 rounded hover:opacity-100"
                        >
                          {copiedMsgId === msg.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <p
                      className={`text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user" ? "text-white" : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {msg.content}
                    </p>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                        {msg.sources.slice(0, 4).map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span className="truncate max-w-[180px]">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
                {error}
              </div>
            )}

            {clipboardNotice && (
              <p className="text-xs text-blue-600 dark:text-sky-400 font-medium">{clipboardNotice}</p>
            )}

            {/* Thumb-Zone Prompt Composer with 1-Click Clipboard Injection */}
            <form onSubmit={handleSendPrompt} className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <textarea
                ref={promptTextareaRef}
                rows={3}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Escribe o inyecta desde el portapapeles tu indicación para AIStudio..."
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePasteFromClipboard("composer")}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-sky-400/40 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ClipboardPaste className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    Inyectar portapapeles
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("notes")}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4" />
                    Notas ({notes.length})
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={sending || !promptInput.trim()}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? "Procesando..." : "Ejecutar en AIStudio"}
                </button>
              </div>
            </form>
          </div>

          {/* Desktop Quick Sidebar: Saved Prompts + Active Model Summary */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Inserción rápida de notas
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("notes")}
                  className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                >
                  Gestionar
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {notes.slice(0, 4).map((note) => (
                  <div key={note.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{note.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {note.kind === "system" ? "Instrucción de sistema" : "Indicación"} · {note.updatedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (note.kind === "system") {
                          handleApplySystemInstruction(note.content, note.title);
                        } else {
                          setPromptInput((prev) => (prev.trim() ? `${prev.trim()}\n\n${note.content}` : note.content));
                        }
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-sky-200 hover:bg-blue-600 hover:text-white transition-colors shrink-0"
                    >
                      {note.kind === "system" ? "Aplicar" : "Insertar"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Modelo y parámetros activos
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("models")}
                  className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                >
                  Cambiar
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeModel.provider} · {activeModel.name} ({activeModel.contextWindow}). {activeModel.specialty}
              </p>
              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
                <span>Búsqueda Web en tiempo real</span>
                <input
                  type="checkbox"
                  checked={activeChat.useSearch}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    updateActiveChat((c) => ({ ...c, useSearch: checked }));
                  }}
                  className="w-4 h-4 rounded"
                />
              </label>
            </div>
          </aside>
        </section>
      )}

      {/* TAB 2: MULTI-PROVIDER MODEL LIBRARY */}
      {activeTab === "models" && (
        <section className="space-y-5">
          <div className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Biblioteca de modelos y perfiles AIStudio
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Alterna entre perfiles para Google Gemini, GitHub Copilot, xAI Grok, Meta AI Muse y Chatbot API. Los perfiles se ejecutan en el motor Gemini del servidor con instrucciones especializadas.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <label htmlFor="aistudio-temp" className="font-semibold text-slate-700 dark:text-sky-200">
                  Temperatura: {activeChat.temperature.toFixed(1)}
                </label>
                <input
                  id="aistudio-temp"
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.1}
                  value={activeChat.temperature}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateActiveChat((c) => ({ ...c, temperature: val }));
                  }}
                  className="w-28"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {MODEL_LIBRARY.map((model) => {
                const selected = model.id === activeChat.modelId;
                return (
                  <div
                    key={model.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                      selected
                        ? "border-blue-600 dark:border-sky-400 bg-blue-50/40 dark:bg-sky-950/30"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60"
                    }`}
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500 dark:text-sky-300 tabular-nums">
                        {model.provider} · Ventana {model.contextWindow}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Bot className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                        {model.name}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {model.specialty}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateActiveChat((c) => ({ ...c, modelId: model.id }));
                        setActiveTab("chat");
                      }}
                      className={`min-h-[44px] w-full rounded-xl text-xs font-semibold transition-colors ${
                        selected
                          ? "bg-blue-600 text-white"
                          : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {selected ? "Activo en el chat" : "Usar este modelo"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: RECENT CHATS & SMART SESSION MEMORY */}
      {activeTab === "recent" && (
        <section className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Chats recientes y Memoria de sesión inteligente
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Sistemobile recuerda automáticamente tu último chat activo y su URL para que nunca pierdas el contexto al cambiar de app.
              </p>
            </div>
            <input
              type="text"
              value={recentFilter}
              onChange={(e) => setRecentFilter(e.target.value)}
              placeholder="Filtrar historial o URL..."
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredRecentChats.map((chat) => {
              const isCurrent = chat.id === activeChat.id;
              const modelMeta = MODEL_LIBRARY.find((m) => m.id === chat.modelId) || MODEL_LIBRARY[0];
              return (
                <div key={chat.id} className="py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {chat.title}
                      {isCurrent && (
                        <span className="ml-2 text-xs font-semibold text-blue-600 dark:text-sky-400">
                          · Activo ahora
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate tabular-nums">
                      {chat.sessionUrl} · {modelMeta.name} · {chat.messages.length} mensajes · {chat.updatedAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChatId(chat.id);
                        setActiveTab("chat");
                      }}
                      className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                    >
                      Reanudar
                    </button>
                    {chats.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setChats((prev) => {
                            const remaining = prev.filter((c) => c.id !== chat.id);
                            if (chat.id === activeChat.id && remaining[0]) {
                              setActiveChatId(remaining[0].id);
                            }
                            return remaining;
                          });
                        }}
                        aria-label="Eliminar sesión"
                        className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: PROMPT & NOTES HUB + SYSTEM INSTRUCTION BUILDER */}
      {activeTab === "notes" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Centro de indicaciones y notas */}
          <div className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <NotebookPen className="w-5 h-5 text-blue-600 dark:text-sky-400" />
                Centro de indicaciones y notas
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Redacta, pega desde el portapapeles y organiza indicaciones antes de insertarlas en el chat.
              </p>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Título de la nota o prompt..."
                  className="sm:col-span-2 min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
                <select
                  aria-label="Tipo de nota"
                  value={noteKind}
                  onChange={(e) => setNoteKind(e.target.value as AiStudioPromptNote["kind"])}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="prompt">Indicación (Prompt)</option>
                  <option value="system">Instrucción sistema</option>
                  <option value="note">Nota rápida</option>
                </select>
              </div>

              <textarea
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Redacta aquí tu indicación o borrador..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-white focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboard("note")}
                  className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-sky-200 flex items-center gap-1.5"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  Pegar del portapapeles
                </button>
                <button
                  type="submit"
                  disabled={!noteContent.trim()}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
                >
                  Guardar en bloc
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {notes.map((note) => (
                <div key={note.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{note.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {note.kind === "system"
                          ? "Instrucción del sistema"
                          : note.kind === "prompt"
                            ? "Indicación lista"
                            : "Nota personal"}{" "}
                        · {note.updatedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotes((prev) => prev.filter((n) => n.id !== note.id))}
                      aria-label="Eliminar nota"
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {note.content}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPromptInput((prev) => (prev.trim() ? `${prev.trim()}\n\n${note.content}` : note.content));
                        setActiveTab("chat");
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Insertar en chat
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplySystemInstruction(note.content, note.title)}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-sky-200"
                    >
                      Usar como sistema
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Creador de instrucciones del sistema */}
          <div className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-blue-600 dark:text-sky-400" />
                Creador de instrucciones del sistema
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Construye instrucciones complejas sobre la marcha y aplícalas directamente a tu sesión activa.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="sys-role" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Rol del modelo
                </label>
                <select
                  id="sys-role"
                  value={sysRole}
                  onChange={(e) => setSysRole(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Desarrollador Full-Stack y Android">Desarrollador Full-Stack y Android</option>
                  <option value="Arquitecto de Prompts e Inteligencia Artificial">
                    Arquitecto de Prompts e Inteligencia Artificial
                  </option>
                  <option value="Revisor de Seguridad y Código GitHub">Revisor de Seguridad y Código GitHub</option>
                  <option value="Diseñador de APIs y Microservicios">Diseñador de APIs y Microservicios</option>
                  <option value="Asistente Creativo Multimodal">Asistente Creativo Multimodal</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sys-tone" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Tono de respuesta
                  </label>
                  <select
                    id="sys-tone"
                    value={sysTone}
                    onChange={(e) => setSysTone(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="Directo, técnico y estructurado">Directo, técnico y estructurado</option>
                    <option value="Didáctico paso a paso">Didáctico paso a paso</option>
                    <option value="Ultra conciso para lectura móvil">Ultra conciso para lectura móvil</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sys-format" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Formato de salida
                  </label>
                  <select
                    id="sys-format"
                    value={sysFormat}
                    onChange={(e) => setSysFormat(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="Bloques de código limpios y pasos claros">Código limpio y pasos claros</option>
                    <option value="JSON estructurado válido">JSON estructurado válido</option>
                    <option value="Lista de verificación accionable">Lista accionable</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sysLanguageRule}
                    onChange={(e) => setSysLanguageRule(e.target.checked)}
                    className="rounded"
                  />
                  Forzar idioma ({language})
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sysConciseRule}
                    onChange={(e) => setSysConciseRule(e.target.checked)}
                    className="rounded"
                  />
                  Optimizado sin relleno
                </label>
              </div>

              <div>
                <label htmlFor="sys-extra" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Reglas o restricciones personalizadas
                </label>
                <textarea
                  id="sys-extra"
                  rows={2}
                  value={sysExtraRules}
                  onChange={(e) => setSysExtraRules(e.target.value)}
                  placeholder="Ej. Incluye siempre pruebas unitarias o valida esquemas con Zod..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-sky-300">
                  Vista previa de instrucción compilada
                </p>
                <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {compiledSystemInstruction}
                </pre>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleApplySystemInstruction(compiledSystemInstruction, sysRole);
                    setActiveTab("chat");
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                >
                  Aplicar al chat activo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const saved: AiStudioPromptNote = {
                      id: `note_sys_${Date.now()}`,
                      title: `Sistema · ${sysRole}`,
                      kind: "system",
                      content: compiledSystemInstruction,
                      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    };
                    setNotes((prev) => [saved, ...prev]);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-sky-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Guardar en Centro de notas
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Aviso Legal Independiente */}
      <section className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-slate-50 dark:bg-slate-950/80 p-4 md:p-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <p className="font-semibold text-slate-900 dark:text-sky-200 mb-1">
          Aviso legal · AIStudio sistemobile
        </p>
        <p>
          La app AIStudio es un proyecto independiente creado por el equipo de §ç∆π£® para la comunidad de desarrolladores. No está afiliada, respaldada ni relacionada oficialmente con Google ni con Google AI Studio.
        </p>
      </section>

      {/* Native Mobile Thumb-Zone Bottom Navigation Bar (<= 15% viewport height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-sky-400/35 grid grid-cols-4 items-center"
        aria-label="Navegación móvil de AIStudio"
      >
        {[
          { id: "chat", label: "Chat", icon: MessageSquare },
          { id: "models", label: "Modelos", icon: Cpu },
          { id: "recent", label: "Recientes", icon: History },
          { id: "notes", label: "Notas", icon: NotebookPen },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as CompanionTab)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? "text-blue-600 dark:text-sky-400"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
