import { useMemo, useState } from "react";
import { ArrowLeft, ArrowLeftRight, Check, Copy, Globe, Languages, Loader2 } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "../data/sistemobileData";
import { ReadAloudBar } from "./ReadAloudBar";

interface TranslateViewProps {
  primaryLanguage: string;
  secondaryLanguage: string;
  onBack?: () => void;
}

export function TranslateView({ primaryLanguage, secondaryLanguage, onBack }: TranslateViewProps) {
  const [tab, setTab] = useState<"text" | "website">("text");
  const [sourceLang, setSourceLang] = useState("Detectar idioma");
  const [targetLang, setTargetLang] = useState(secondaryLanguage || "Inglés");
  const [langFilter, setLangFilter] = useState("");
  const [sourceText, setSourceText] = useState(
    "Explora la Web en más de 130 idiomas y traduce sitios completos con un solo clic desde Sistemobile."
  );
  const [translatedResult, setTranslatedResult] = useState<{
    detectedLanguage: string;
    translatedText: string;
    pronunciationTip: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Website translation state
  const [siteUrl, setSiteUrl] = useState("https://en.wikipedia.org/wiki/Mobile_operating_system");
  const [siteTargetLang, setSiteTargetLang] = useState(primaryLanguage || "Español");
  const [siteTranslation, setSiteTranslation] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredLanguages = useMemo(() => {
    const q = langFilter.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter((l) => l.toLowerCase().includes(q));
  }, [langFilter]);

  const handleSwapLanguages = () => {
    if (sourceLang === "Detectar idioma") {
      setSourceLang(targetLang);
      setTargetLang(primaryLanguage);
    } else {
      const prevSource = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(prevSource);
    }
    if (translatedResult?.translatedText) {
      setSourceText(translatedResult.translatedText);
      setTranslatedResult(null);
    }
  };

  const handleTranslateText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sourceText,
          sourceLang,
          targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al traducir texto.");
      setTranslatedResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo traducir.");
    } finally {
      setLoading(false);
    }
  };

  const handleTranslateWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteUrl.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/translate-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: siteUrl.trim(),
          targetLang: siteTargetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo traducir el sitio web.");
      setSiteTranslation(data.translatedContent || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al traducir sitio web.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!translatedResult?.translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedResult.translatedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver al inicio"
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Volver
          </button>
        </div>
      )}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Google Traductor · {SUPPORTED_LANGUAGES.length}+ idiomas disponibles · Traducción web en 1 clic
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
              Explora la Web sin barreras de idioma
            </h1>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab("text")}
              className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === "text"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Texto y Frases
            </button>
            <button
              type="button"
              onClick={() => setTab("website")}
              className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === "website"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Sitio Web Completo
            </button>
          </div>
        </div>

        {/* Searchable language quick filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Filtra entre {SUPPORTED_LANGUAGES.length} idiomas para seleccionar rápidamente en los menús:
          </p>
          <input
            type="text"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            placeholder="Filtrar idioma (ej. Quechua, Japonés...)"
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 sm:w-64"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
            {error}
          </div>
        )}

        {tab === "text" ? (
          <form onSubmit={handleTranslateText} className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="flex-1 min-w-[160px] min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-white"
              >
                <option value="Detectar idioma">Detectar idioma automáticamente</option>
                {filteredLanguages.map((lang) => (
                  <option key={`src-${lang}`} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleSwapLanguages}
                aria-label="Intercambiar idiomas"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>

              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="flex-1 min-w-[160px] min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-white"
              >
                {filteredLanguages.map((lang) => (
                  <option key={`tgt-${lang}`} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
                Traducir
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Texto original
                </span>
                <textarea
                  rows={5}
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Escribe o pega aquí cualquier texto..."
                  className="w-full bg-transparent text-sm md:text-base text-slate-900 dark:text-white focus:outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {translatedResult
                        ? `Detectado: ${translatedResult.detectedLanguage} → ${targetLang}`
                        : `Traducción (${targetLang})`}
                    </span>
                    {translatedResult && (
                      <button
                        type="button"
                        onClick={() => void handleCopy()}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? "Copiado" : "Copiar"}
                      </button>
                    )}
                  </div>
                  <p className="text-sm md:text-base text-slate-900 dark:text-white leading-relaxed min-h-[100px] whitespace-pre-line">
                    {translatedResult
                      ? translatedResult.translatedText
                      : "Pulsa «Traducir» para ver el resultado al instante."}
                  </p>
                </div>

                {translatedResult?.pronunciationTip && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    Pronunciación: {translatedResult.pronunciationTip}
                  </p>
                )}
              </div>
            </div>

            {translatedResult?.translatedText && (
              <ReadAloudBar text={translatedResult.translatedText} language={targetLang} compact />
            )}
          </form>
        ) : (
          <form onSubmit={handleTranslateWebsite} className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="url"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  placeholder="https://ejemplo.com/articulo"
                  className="w-full min-h-[44px] bg-transparent text-sm font-mono text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <select
                value={siteTargetLang}
                onChange={(e) => setSiteTargetLang(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-white"
              >
                {filteredLanguages.map((lang) => (
                  <option key={`site-${lang}`} value={lang}>
                    Traducir a: {lang}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                Traducir sitio
              </button>
            </div>

            {siteTranslation ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 text-sm leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-200">
                  {siteTranslation}
                </div>
                <ReadAloudBar text={siteTranslation} language={siteTargetLang} />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Introduce cualquier enlace web público para leer y traducir su contenido completo en {siteTargetLang} con un solo clic.
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
