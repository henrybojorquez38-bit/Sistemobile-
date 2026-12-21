import { useEffect, useState } from "react";
import {
  CheckSquare,
  ExternalLink,
  ListPlus,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import { ChatMessage, OsTask } from "../types";
import { ReadAloudBar } from "./ReadAloudBar";
import { buildWebSearchUrl, formatShortAiError } from "../utils/urlSearch";

interface AiModeViewProps {
  language: string;
  initialPrompt?: string;
  onConsumeInitialPrompt: () => void;
  tasks: OsTask[];
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

const AI_QUICK_PROMPTS = [
  "Organiza un itinerario de 3 días en Oaxaca con presupuesto moderado",
  "Crea una lista de verificación para migrar mis contraseñas y activar 2FA",
  "Explícame de forma sencilla cómo funciona el cifrado de extremo a extremo",
  "Prepara una rutina semanal de estudio de inglés de 20 minutos al día",
];

export function AiModeView({
  language,
  initialPrompt,
  onConsumeInitialPrompt,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}: AiModeViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-ai",
      role: "model",
      content:
        "Bienvenido al Modo IA de Sistemobile. Pregúntame sobre cualquier tema web complejo, pídeme planificar viajes o proyectos y convierte cualquier paso en tareas automáticas.",
      timestamp: "Ahora",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string>("");
  const [newTaskInput, setNewTaskInput] = useState("");

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);
    setError(null);
    setLastPrompt(trimmed);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome-ai")
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/ai-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          language,
          mode: "assistant",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const rawErr = typeof data?.error === "string" ? data.error : "";
        throw new Error(formatShortAiError(rawErr, res.status, language === "Inglés" ? "en" : "es"));
      }

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: "model",
        content: data.reply || "Sin respuesta disponible.",
        sources: data.sources || [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      setError(
        formatShortAiError(
          err instanceof Error ? err.message : "",
          undefined,
          language === "Inglés" ? "en" : "es"
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const p = initialPrompt.trim();
      onConsumeInitialPrompt();
      void sendMessage(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const extractTasksFromMessage = (content: string) => {
    const lines = content
      .split("\n")
      .map((line) => line.replace(/^[-*•\d.)\s]+/, "").replace(/\*\*/g, "").trim())
      .filter((line) => line.length >= 10 && line.length <= 120);

    const candidates = lines.slice(0, 4);
    if (candidates.length === 0) {
      onAddTask(content.slice(0, 90));
      return;
    }
    for (const item of candidates) {
      onAddTask(item);
    }
  };

  const lastModelMessage = [...messages].reverse().find((m) => m.role === "model" && m.id !== "welcome-ai");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Conversational AI Workspace */}
      <section className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              IA integrada · Búsqueda web en vivo · Idioma: {language}
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Modo IA de Sistemobile
            </h1>
          </div>
        </div>

        {/* Suggested Prompts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {AI_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendMessage(prompt)}
              className="min-h-[48px] p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 dark:hover:border-blue-400 text-left text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Message Stream */}
        <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-4 space-y-3 ${
                msg.role === "user"
                  ? "bg-blue-600 text-white ml-6 md:ml-16"
                  : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-2 md:mr-8"
              }`}
            >
              <div className="flex items-center justify-between gap-3 text-xs opacity-75">
                <span className="font-semibold">{msg.role === "user" ? "Tú" : "Modo IA"}</span>
                <span className="tabular-nums">{msg.timestamp}</span>
              </div>

              <div className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</div>

              {msg.role === "model" && msg.id !== "welcome-ai" && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => extractTasksFromMessage(msg.content)}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1.5 transition-colors"
                  >
                    <ListPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Convertir en tareas
                  </button>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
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
              )}
            </div>
          ))}

          {loading && (
            <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              Consultando fuentes web y redactando respuesta...
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            {lastPrompt && (
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={buildWebSearchUrl(lastPrompt, "duckduckgo")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800"
                >
                  DuckDuckGo
                </a>
                <a
                  href={buildWebSearchUrl(lastPrompt, "google")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                >
                  Google
                </a>
              </div>
            )}
          </div>
        )}

        {lastModelMessage && <ReadAloudBar text={lastModelMessage.content} language={language} compact />}

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Haz una pregunta difícil o pide organizar una tarea..."
            className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[46px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Enviar
          </button>
        </form>
      </section>

      {/* Automated Task Organizer Sidebar */}
      <aside className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {tasks.filter((t) => !t.done).length} pendientes · {tasks.filter((t) => t.done).length} completadas
          </p>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Gestor de tareas integrado
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Guarda pasos sugeridos por Modo IA o añade recordatorios rápidos sincronizados localmente.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTaskInput.trim()) return;
            onAddTask(newTaskInput.trim());
            setNewTaskInput("");
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={newTaskInput}
            onChange={(e) => setNewTaskInput(e.target.value)}
            placeholder="Nueva tarea..."
            className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            aria-label="Añadir tarea"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {tasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Aún no tienes tareas. Usa «Convertir en tareas» en cualquier respuesta de Modo IA.
            </p>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="py-3 flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-0 min-h-[44px] py-1"
                >
                  {task.done ? (
                    <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span
                    className={`text-sm leading-snug ${
                      task.done
                        ? "line-through text-slate-400 dark:text-slate-500"
                        : "text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {task.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label="Eliminar tarea"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
