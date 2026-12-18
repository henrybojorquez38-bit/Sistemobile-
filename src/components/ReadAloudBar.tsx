import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";

interface ReadAloudBarProps {
  text: string;
  language?: string;
  compact?: boolean;
}

const LANG_BCP47: Record<string, string> = {
  Español: "es-ES",
  Inglés: "en-US",
  Francés: "fr-FR",
  Portugués: "pt-BR",
  Alemán: "de-DE",
  Italiano: "it-IT",
  Japonés: "ja-JP",
  Coreano: "ko-KR",
  "Chino (simplificado)": "zh-CN",
  Árabe: "ar-SA",
  Hindi: "hi-IN",
  Ruso: "ru-RU",
};

export function ReadAloudBar({ text, language = "Español", compact = false }: ReadAloudBarProps) {
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);
  const [rate, setRate] = useState<number>(1);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const fallbackTimerRef = useRef<number | null>(null);
  const boundaryFiredRef = useRef<boolean>(false);

  const tokens = useMemo(() => {
    const clean = text.replace(/\*\*|##|`/g, "").trim();
    if (!clean) return [];
    const words: Array<{ word: string; start: number; end: number }> = [];
    const regex = /\S+/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(clean)) !== null) {
      words.push({
        word: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    }
    return words;
  }, [text]);

  const plainText = useMemo(() => text.replace(/\*\*|##|`/g, "").trim(), [text]);

  const clearFallbackTimer = () => {
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  useEffect(() => {
    setSpeechSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      clearFallbackTimer();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    // Reset if text changes
    clearFallbackTimer();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setActiveWordIndex(-1);
  }, [plainText]);

  const handlePlay = () => {
    if (!plainText || tokens.length === 0) return;

    if (!speechSupported) {
      // Visual word-follow fallback if browser lacks Web Speech synthesis
      setStatus("playing");
      let idx = activeWordIndex >= 0 ? activeWordIndex : 0;
      setActiveWordIndex(idx);
      clearFallbackTimer();
      fallbackTimerRef.current = window.setInterval(() => {
        idx += 1;
        if (idx >= tokens.length) {
          clearFallbackTimer();
          setStatus("idle");
          setActiveWordIndex(-1);
        } else {
          setActiveWordIndex(idx);
        }
      }, Math.round(320 / rate));
      return;
    }

    const synth = window.speechSynthesis;
    if (status === "paused") {
      synth.resume();
      setStatus("playing");
      return;
    }

    synth.cancel();
    clearFallbackTimer();
    boundaryFiredRef.current = false;

    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = LANG_BCP47[language] || "es-ES";
    utterance.rate = rate;

    utterance.onboundary = (event) => {
      if (typeof event.charIndex === "number") {
        boundaryFiredRef.current = true;
        clearFallbackTimer();
        const foundIdx = tokens.findIndex((t) => event.charIndex >= t.start && event.charIndex <= t.end + 1);
        if (foundIdx !== -1) {
          setActiveWordIndex(foundIdx);
        }
      }
    };

    utterance.onend = () => {
      clearFallbackTimer();
      setStatus("idle");
      setActiveWordIndex(-1);
    };

    utterance.onerror = () => {
      clearFallbackTimer();
      setStatus("idle");
      setActiveWordIndex(-1);
    };

    setStatus("playing");
    setActiveWordIndex(0);
    synth.speak(utterance);

    // Fallback progression only if browser engine doesn't emit onboundary within 900ms
    let fallbackIdx = 0;
    fallbackTimerRef.current = window.setInterval(() => {
      if (boundaryFiredRef.current) {
        clearFallbackTimer();
        return;
      }
      fallbackIdx += 1;
      if (fallbackIdx < tokens.length) {
        setActiveWordIndex(fallbackIdx);
      } else {
        clearFallbackTimer();
      }
    }, Math.round(330 / rate));
  };

  const handlePause = () => {
    clearFallbackTimer();
    if (speechSupported) {
      window.speechSynthesis.pause();
    }
    setStatus("paused");
  };

  const handleStop = () => {
    clearFallbackTimer();
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setActiveWordIndex(-1);
  };

  if (!plainText) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Haz que Google lo lea
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lectura guiada en {language} · Seguimiento palabra por palabra
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5">
            {[0.85, 1, 1.25].map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => setRate(speed)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                  rate === speed
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>

          {status === "playing" ? (
            <button
              type="button"
              onClick={handlePause}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Pause className="w-4 h-4" />
              Pausar
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlay}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-2 hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" />
              {status === "paused" ? "Continuar" : "Escuchar"}
            </button>
          )}

          {status !== "idle" && (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Detener lectura"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <Square className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {(!compact || status !== "idle") && (
        <div className="rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5 text-sm leading-7 text-slate-700 dark:text-slate-300 max-h-48 overflow-y-auto">
          {tokens.map((token, idx) => {
            const isActive = idx === activeWordIndex;
            const isSpoken = activeWordIndex > idx;
            return (
              <span
                key={`${idx}-${token.start}`}
                className={`inline-block mr-1 px-0.5 rounded transition-colors duration-100 ${
                  isActive
                    ? "bg-blue-600 text-white font-semibold"
                    : isSpoken
                    ? "text-slate-900 dark:text-slate-100"
                    : ""
                }`}
              >
                {token.word}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
