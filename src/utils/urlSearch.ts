export type WebSearchEngine = "duckduckgo" | "google";

export interface ClassifiedSearchInput {
  kind: "url" | "query";
  value: string;
}

const DISALLOWED_PROTOCOL_RE = /^(javascript|data|vbscript|file|blob):/i;
const HAS_HTTP_PROTOCOL_RE = /^https?:\/\//i;
const LOCALHOST_RE = /^localhost(:\d{1,5})?(\/.*)?$/i;
const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?(\/.*)?$/;
const DOMAIN_RE =
  /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(?::\d{1,5})?(?:[/?#].*)?$/;

function isSafeHttpUrl(candidate: string): string | null {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function classifySearchInput(raw: string): ClassifiedSearchInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: "query", value: "" };
  }

  // Never treat dangerous schemes as direct navigable URLs
  if (DISALLOWED_PROTOCOL_RE.test(trimmed)) {
    return { kind: "query", value: trimmed };
  }

  // Any input containing whitespace is treated as a web search query
  if (/\s/.test(trimmed)) {
    return { kind: "query", value: trimmed };
  }

  if (HAS_HTTP_PROTOCOL_RE.test(trimmed)) {
    const safe = isSafeHttpUrl(trimmed);
    if (safe) return { kind: "url", value: safe };
    return { kind: "query", value: trimmed };
  }

  if (LOCALHOST_RE.test(trimmed) || IPV4_RE.test(trimmed)) {
    const safe = isSafeHttpUrl(`http://${trimmed}`);
    if (safe) return { kind: "url", value: safe };
  }

  if (DOMAIN_RE.test(trimmed)) {
    const safe = isSafeHttpUrl(`https://${trimmed}`);
    if (safe) return { kind: "url", value: safe };
  }

  return { kind: "query", value: trimmed };
}

export function buildWebSearchUrl(
  query: string,
  engine: WebSearchEngine,
  categoryTab = "all"
): string {
  const q = encodeURIComponent(query.trim());
  if (!q) {
    return engine === "google" ? "https://www.google.com/" : "https://duckduckgo.com/";
  }

  if (engine === "google") {
    switch (categoryTab) {
      case "images":
        return `https://www.google.com/search?tbm=isch&q=${q}`;
      case "videos":
      case "short_videos":
        return `https://www.google.com/search?tbm=vid&q=${q}`;
      case "location":
        return `https://www.google.com/maps/search/?api=1&query=${q}`;
      case "files":
        return `https://www.google.com/search?q=${q}+filetype%3Apdf`;
      case "memes":
        return `https://www.google.com/search?tbm=isch&q=${q}+meme`;
      default:
        return `https://www.google.com/search?q=${q}`;
    }
  }

  switch (categoryTab) {
    case "images":
      return `https://duckduckgo.com/?q=${q}&iax=images&ia=images`;
    case "videos":
    case "short_videos":
      return `https://duckduckgo.com/?q=${q}&iax=videos&ia=videos`;
    case "location":
      return `https://duckduckgo.com/?q=${q}&iaxm=maps`;
    case "files":
      return `https://duckduckgo.com/?q=${q}+filetype%3Apdf`;
    case "memes":
      return `https://duckduckgo.com/?q=${q}+meme&iax=images&ia=images`;
    default:
      return `https://duckduckgo.com/?q=${q}`;
  }
}

export function openExternalInNewTab(rawUrl: string): boolean {
  const safe = isSafeHttpUrl(rawUrl);
  if (!safe || typeof document === "undefined") return false;
  try {
    const anchor = document.createElement("a");
    anchor.href = safe;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return true;
  } catch {
    return false;
  }
}

export function isRateLimitError(status?: number, rawMessage?: string): boolean {
  const msg = String(rawMessage || "");
  return (
    status === 429 ||
    /\b429\b|RESOURCE_EXHAUSTED|rate[_\s-]?limit|quota|l[íi]mite temporal/i.test(msg)
  );
}

const BILLING_OR_KEY_RE =
  /facturaci|billing|settings\s*>\s*secrets|secrets|clave de api|api[_\s-]?key|permission_denied/i;

export function formatShortAiError(
  rawMessage: string,
  status?: number,
  lang: "es" | "en" = "es"
): string {
  if (isRateLimitError(status, rawMessage)) {
    return lang === "en"
      ? "AI reached its temporary limit (429). Try again in a few seconds; your normal web search still works."
      : "La IA alcanzó el límite temporal (429). Intenta de nuevo en unos segundos; tu búsqueda normal sigue funcionando.";
  }

  if (BILLING_OR_KEY_RE.test(rawMessage) || status === 403) {
    return lang === "en"
      ? "AI is temporarily unavailable. Your normal web search still works."
      : "La IA no está disponible en este momento. Tu búsqueda normal sigue funcionando.";
  }

  const trimmed = rawMessage.trim();
  if (trimmed && trimmed.length <= 160) {
    return trimmed;
  }

  return lang === "en"
    ? "AI could not respond right now. Your normal web search still works."
    : "La IA no pudo responder en este momento. Tu búsqueda normal sigue funcionando.";
}
