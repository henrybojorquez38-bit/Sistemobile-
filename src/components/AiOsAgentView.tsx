import { useRef, useState } from "react";
import {
  BrainCircuit,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  Workflow,
  X,
} from "lucide-react";
import {
  AiMemoryItem,
  AiOsExecutedAction,
  AiOsMessage,
  NavSection,
} from "../types";

interface AiOsAgentViewProps {
  language: string;
  memories: AiMemoryItem[];
  onAddMemory: (text: string) => void;
  onDeleteMemory: (id: string) => void;
  onExecuteAction: (action: AiOsExecutedAction) => void;
  currentSystemState: {
    goMode: boolean;
    enhancedProtection: boolean;
    darkMode: boolean;
    tasksCount: number;
    tabsCount: number;
  };
  onNavigate: (section: NavSection) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const ARCHITECTURE_LAYERS = [
  {
    id: "reasoning",
    title: "Núcleo de razonamiento (LLM / LRM)",
    summary:
      "Utiliza Modelos de Lenguaje Grandes y Modelos de Razonamiento (como Gemini, GPT o Claude) para procesar contexto multimodal, deducir intenciones y estructurar respuestas lógicas antes de actuar o hablar.",
    details: [
      "Analiza texto, voz e imágenes en un mismo espacio de contexto.",
      "Decide qué herramientas o funciones del sistema invocar mediante Function Calling.",
      "Separa la planificación interna de la respuesta final para evitar errores.",
    ],
    inSistemobile: "Impulsado por gemini-4-hydrogen con búsqueda web verificada y llamadas de función nativas.",
  },
  {
    id: "voice",
    title: "Interfaz de voz en tiempo real",
    summary:
      "Combina reconocimiento de voz (STT) y síntesis de voz neuronal (TTS) de baja latencia para mantener conversaciones fluidas y manos libres sin pausas artificiales.",
    details: [
      "Captura voz continua desde el micrófono con transcripción inmediata.",
      "Permite interrumpir o encadenar órdenes sin volver al teclado.",
      "Sintetiza respuestas claras en voz alta adaptadas al idioma activo.",
    ],
    inSistemobile: "Micrófono STT integrado con respuesta vocal automática TTS activable en un toque.",
  },
  {
    id: "memory",
    title: "Memoria persistente y contexto",
    summary:
      "Almacena interacciones pasadas, preferencias y notas del usuario para mantener coherencia a lo largo del tiempo y personalizar cada solución.",
    details: [
      "Guarda hechos y preferencias explícitas entre sesiones.",
      "Inyecta el contexto relevante en cada consulta sin obligarte a repetir datos.",
      "Ofrece control transparente para revisar, añadir o borrar recuerdos.",
    ],
    inSistemobile: "Banco de memoria persistente editable conectado al razonamiento del agente.",
  },
  {
    id: "actions",
    title: "Capacidad de acción (Agentes)",
    summary:
      "No solo conversa: posee permisos estructurados para ejecutar tareas reales en el entorno digital como abrir aplicaciones, crear recordatorios, cambiar ajustes o buscar en la web.",
    details: [
      "Traduce lenguaje natural en comandos seguros sobre el sistema operativo.",
      "Registra cada acción ejecutada para mantener trazabilidad clara.",
      "Combina búsqueda web en vivo con flujos de automatización local.",
    ],
    inSistemobile: "Ejecuta apertura de módulos, tareas, pestañas y ajustes del navegador en vivo.",
  },
];

const MARKET_EXAMPLES = [
  {
    name: "Google Gemini (Android y ChromeOS)",
    approach: "Capa inteligente sobre el sistema operativo",
    description:
      "Razona sobre lo que aparece en pantalla, mantiene conversaciones fluidas mediante Gemini Live y coordina acciones entre apps de Google y del dispositivo.",
    strength: "Integración profunda con búsqueda web, cámara y productividad.",
  },
  {
    name: "Apple Intelligence (iOS / macOS)",
    approach: "Contexto personal integrado en el sistema",
    description:
      "Combina modelos locales y en la nube privada para comprender correos, mensajes y archivos, ejecutando acciones coordinadas entre aplicaciones nativas.",
    strength: "Continuidad con datos personales y ejecución en el dispositivo.",
  },
  {
    name: "Rabbit OS / Humane Ai Pin",
    approach: "Hardware y OS centrados en voz e IA",
    description:
      "Propuestas experimentales diseñadas desde cero para operar mediante lenguaje natural y agentes de acción, reduciendo o eliminando las ventanas tradicionales.",
    strength: "Interacción directa orientada a intenciones en lugar de menús.",
  },
];

const AGENT_QUICK_COMMANDS = [
  "Activa Google Go para ahorrar datos y guarda en mi memoria que uso conexión móvil limitada",
  "Crea una tarea para organizar mis documentos de viaje y abre el Traductor",
  "Abre una pestaña nueva llamada Noticias de Ciencia en el grupo Lectura",
  "¿Qué hora o estado tiene ahora el sistema y qué recomendaciones de seguridad me das?",
];

export function AiOsAgentView({
  language,
  memories,
  onAddMemory,
  onDeleteMemory,
  onExecuteAction,
  currentSystemState,
  onNavigate,
}: AiOsAgentViewProps) {
  const [subTab, setSubTab] = useState<"prototype" | "architecture" | "market">("prototype");
  const [selectedLayerId, setSelectedLayerId] = useState<string>(ARCHITECTURE_LAYERS[0].id);

  // Prototype state
  const [messages, setMessages] = useState<AiOsMessage[]>([
    {
      id: "aios-welcome",
      role: "model",
      content:
        "Soy el Agente AI OS de Sistemobile. Puedo conversar por voz o texto, analizar imágenes que adjuntes, recordar tus preferencias y ejecutar acciones reales en el sistema (abrir Lens o Traductor, activar Google Go, crear tareas o abrir pestañas).",
      timestamp: "Ahora",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice STT & TTS state
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Multimodal image attachment
  const [attachedImage, setAttachedImage] = useState<{ dataUrl: string; mimeType: string } | null>(null);

  // Manual memory input
  const [memoryDraft, setMemoryDraft] = useState("");

  const speakReply = (text: string) => {
    if (!autoSpeak || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/\*\*|##|`/g, "").trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = language === "Inglés" ? "en-US" : "es-ES";
    utter.rate = 1.04;
    window.speechSynthesis.speak(utter);
  };

  const sendAgentTurn = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if ((!trimmed && !attachedImage) || loading) return;

    const userMessage: AiOsMessage = {
      id: `aios-u-${Date.now()}`,
      role: "user",
      content: trimmed || "Analiza esta imagen y dime qué acción recomiendas.",
      imagePreview: attachedImage?.dataUrl,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput("");
    const currentImage = attachedImage;
    setAttachedImage(null);
    setLoading(true);
    setError(null);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.id !== "aios-welcome")
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/ai-os", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiHistory,
          memories: memories.map((m) => m.text),
          systemState: currentSystemState,
          language,
          imageBase64: currentImage?.dataUrl,
          mimeType: currentImage?.mimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "El agente AI OS no pudo completar la acción.");

      const executedActions = (data.executedActions || []) as AiOsExecutedAction[];
      for (const action of executedActions) {
        onExecuteAction(action);
      }

      const replyText = (data.reply as string) || "Acción completada.";
      const modelMessage: AiOsMessage = {
        id: `aios-m-${Date.now()}`,
        role: "model",
        content: replyText,
        executedActions,
        sources: data.sources || [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, modelMessage]);
      speakReply(replyText);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de comunicación con el núcleo AI OS.");
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceCapture = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Tu navegador no soporta captura de voz directa. Puedes escribir o adjuntar una imagen.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const rec = new SpeechRec();
    rec.lang = language === "Inglés" ? "en-US" : "es-ES";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setListening(false);
      if (transcript) {
        void sendAgentTurn(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setError("No se pudo detectar audio del micrófono.");
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedImage({
          dataUrl: reader.result,
          mimeType: file.type || "image/jpeg",
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const activeLayer =
    ARCHITECTURE_LAYERS.find((layer) => layer.id === selectedLayerId) || ARCHITECTURE_LAYERS[0];

  return (
    <div className="space-y-6">
      {/* Sub-navigation Header */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sistema Operativo impulsado por IA · Agente Conversacional Multimodal · {language}
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              AI OS de Sistemobile
            </h1>
          </div>

          <div className="flex flex-wrap items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSubTab("prototype")}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                subTab === "prototype"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Prototipo AI OS
            </button>
            <button
              type="button"
              onClick={() => setSubTab("architecture")}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                subTab === "architecture"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Arquitectura
            </button>
            <button
              type="button"
              onClick={() => setSubTab("market")}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                subTab === "market"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Herramientas y Mercado
            </button>
          </div>
        </div>
      </section>

      {/* 1. LIVE PROTOTYPE: Multimodal Reasoning + Voice + Persistent Memory + OS Actions */}
      {subTab === "prototype" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Conversational Agent & Action Console */}
          <section className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Agente Conversacional Multimodal
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Voz, texto e imagen · Ejecuta funciones reales en Sistemobile
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  autoSpeak
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                {autoSpeak ? "Voz TTS activa" : "Solo texto"}
              </button>
            </div>

            {/* Quick Action Prompts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AGENT_QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => void sendAgentTurn(cmd)}
                  className="min-h-[48px] p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 text-left text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {cmd}
                </button>
              ))}
            </div>

            {/* Conversation Stream */}
            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl p-4 space-y-3 ${
                    msg.role === "user"
                      ? "bg-blue-600 text-white ml-6 md:ml-16"
                      : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-2 md:mr-8"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs opacity-75">
                    <span className="font-semibold">
                      {msg.role === "user" ? "Usuario" : "Agente AI OS"}
                    </span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>

                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Imagen adjunta al agente multimodal"
                      referrerPolicy="no-referrer"
                      className="max-h-44 rounded-xl object-cover border border-white/20"
                    />
                  )}

                  <div className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</div>

                  {msg.executedActions && msg.executedActions.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        Acciones ejecutadas en el sistema:
                      </p>
                      <ul className="space-y-1">
                        {msg.executedActions.map((act, idx) => (
                          <li
                            key={`${act.name}-${idx}`}
                            className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2"
                          >
                            <Workflow className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{act.summary}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {msg.sources.slice(0, 3).map((src) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <span className="truncate max-w-[160px]">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  Razonando intención y ejecutando acciones del sistema...
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
                {error}
              </div>
            )}

            {/* Attached Image Preview */}
            {attachedImage && (
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                <div className="flex items-center gap-3">
                  <img
                    src={attachedImage.dataUrl}
                    alt="Vista previa adjunta"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Imagen lista para análisis multimodal
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  aria-label="Quitar imagen"
                  className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Multimodal Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendAgentTurn(input);
              }}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <button
                type="button"
                onClick={handleVoiceCapture}
                aria-label="Hablar con AI OS"
                className={`min-h-[46px] min-w-[46px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                  listening
                    ? "bg-rose-600 text-white"
                    : "border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <label
                title="Adjuntar foto al agente"
                className="min-h-[46px] min-w-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0"
              >
                <ImagePlus className="w-4 h-4" />
                <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
              </label>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Da una orden al sistema o pregunta con voz, texto o foto..."
                className="flex-1 min-w-[180px] min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />

              <button
                type="submit"
                disabled={loading || (!input.trim() && !attachedImage)}
                className="min-h-[46px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                Ejecutar
              </button>
            </form>
          </section>

          {/* Persistent Memory & Live System Context Sidebar */}
          <aside className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {memories.length} recuerdos activos · Persistencia local
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Memoria persistente
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                El agente recuerda estas preferencias entre sesiones o guarda nuevas automáticamente cuando se lo pides.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memoryDraft.trim()) return;
                onAddMemory(memoryDraft.trim());
                setMemoryDraft("");
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={memoryDraft}
                onChange={(e) => setMemoryDraft(e.target.value)}
                placeholder="Ej. Prefiero respuestas concisas..."
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                aria-label="Guardar en memoria"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center hover:opacity-90"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {memories.map((mem) => (
                <div key={mem.id} className="py-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                      {mem.text}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">{mem.createdAt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(mem.id)}
                    aria-label="Olvidar memoria"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">Contexto actual del sistema</p>
              <p className="tabular-nums">
                Modo ligero Go: {currentSystemState.goMode ? "Activo" : "Desactivado"} · Protección Mejorada:{" "}
                {currentSystemState.enhancedProtection ? "Activa" : "Estándar"}
              </p>
              <p className="tabular-nums">
                Tareas: {currentSystemState.tasksCount} · Pestañas sincronizadas: {currentSystemState.tabsCount}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* 2. THEORETICAL ARCHITECTURE EXPLORER */}
      {subTab === "architecture" && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Componentes clave de la arquitectura AI OS
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Selecciona cada capa para explorar cómo funciona a nivel teórico y cómo opera dentro de Sistemobile.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              {ARCHITECTURE_LAYERS.map((layer, index) => {
                const isSelected = layer.id === activeLayer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setSelectedLayerId(layer.id)}
                    className={`w-full min-h-[64px] p-4 rounded-2xl border text-left transition-colors ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <p className="text-xs font-mono tabular-nums text-slate-400">0{index + 1}</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{layer.title}</p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 space-y-5">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{activeLayer.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeLayer.summary}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Mecanismos principales
                </p>
                <ul className="space-y-2">
                  {activeLayer.details.map((detail) => (
                    <li
                      key={detail}
                      className="text-sm text-slate-800 dark:text-slate-200 flex items-start gap-2.5"
                    >
                      <span className="text-blue-600 dark:text-blue-400 font-bold" aria-hidden="true">
                        •
                      </span>
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">En Sistemobile:</strong>{" "}
                  {activeLayer.inSistemobile}
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab("prototype")}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Probar en el prototipo
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. ROUTES & CURRENT MARKET EXAMPLES */}
      {subTab === "market" && (
        <div className="space-y-6">
          {/* 3 Strategic Paths */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Ruta 01 · Práctica</p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Desarrollar o programar un prototipo propio
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Prueba ahora mismo nuestro prototipo funcional con Function Calling, voz en tiempo real y memoria persistente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab("prototype")}
                className="min-h-[42px] w-full px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Abrir prototipo AI OS
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Ruta 02 · Inmediata</p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Encontrar una herramienta o app existente
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Explora abajo las plataformas actuales en Android, ChromeOS, iOS y hardware dedicado, o usa Buscar para comparar opciones hoy.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("buscar")}
                className="min-h-[42px] w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Buscar herramientas en la Web
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Ruta 03 · Conceptual</p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Investigar la arquitectura a nivel teórico
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Revisa el diseño de las 4 capas esenciales: razonamiento LLM/LRM, voz de baja latencia, memoria y agentes de acción.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab("architecture")}
                className="min-h-[42px] w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Explorar arquitectura
              </button>
            </div>
          </section>

          {/* Market Examples */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Compass className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Ejemplos actuales en el mercado
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Principales ecosistemas que implementan sistemas operativos o capas agénticas multimodales.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {MARKET_EXAMPLES.map((item) => (
                <article
                  key={item.name}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-400">{item.approach}</p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800">
                    Clave: {item.strength}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
