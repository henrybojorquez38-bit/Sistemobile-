import { SearchCategoryTab, SearchResponseData } from "../types";

export interface OptionPageHistoryEntry {
  id: string;
  title: string;
  url: string;
  tabId: SearchCategoryTab;
  tabLabel: string;
  visitedAt: string;
  timestampMs: number;
  source: "online" | "brown_welft";
}

export interface OfflineKnowledgeEntry {
  key: string;
  query: string;
  tab: SearchCategoryTab;
  answer: string;
  sources: Array<{ title: string; uri: string }>;
  savedAtMs: number;
}

export interface RamPerformanceStats {
  ramEntries: number;
  maxRamEntries: number;
  hits: number;
  misses: number;
  hitRatePercent: number;
  lastLookupMs: number;
  offlineEntries: number;
  heapUsedMb: number | null;
}

const OFFLINE_CACHE_KEY = "sm_brown_welft_cache_v1";
const OPTION_HISTORY_KEY = "sm_option_page_history_v1";
const MAX_RAM_ENTRIES = 60;
const MAX_OFFLINE_ENTRIES = 80;
const MAX_HISTORY_ENTRIES = 40;

// Real in-memory RAM cache (Map preserves insertion order for LRU eviction)
const ramSearchCache = new Map<string, OfflineKnowledgeEntry>();
let ramHits = 0;
let ramMisses = 0;
let lastLookupMs = 0;

// Pre-seeded offline reference entries for Brown/WELFT when there is no Wi-Fi or mobile data
const SEED_OFFLINE_KNOWLEDGE: OfflineKnowledgeEntry[] = [
  {
    key: "seed::brown-welft",
    query: "brown internet welft offline sin wifi",
    tab: "all",
    answer:
      "Motor Brown Internet / WELFT activo en modo local: usa la memoria RAM y el caché guardado en este dispositivo para responder búsquedas y abrir enlaces visitados incluso sin Wi-Fi ni datos móviles. Cuando vuelve la conexión, los resultados se actualizan automáticamente en tiempo real.",
    sources: [
      { title: "Portal de Documentación Web MDN (referencia)", uri: "https://developer.mozilla.org" },
      { title: "Wikipedia (requiere conexión al abrir)", uri: "https://es.wikipedia.org" },
    ],
    savedAtMs: Date.now(),
  },
  {
    key: "seed::commands",
    query: "comandos rapidos sistemobile buscar ia",
    tab: "commands",
    answer:
      "Comandos integrados en la barra:\n• Escribe /ia <consulta> para activar Modo buscar con IA (asistente virtual).\n• Escribe /agente <objetivo> para Superagente.\n• Escribe /privado <consulta> para Buscador privado (sin historial ni memoria).\n• Escribe /nodos o /archivos o /finanza o /memes para filtrar directo.\n• Escribe /fondo para abrir Estilos de fondo Matrix.",
    sources: [{ title: "Google Search", uri: "https://www.google.com" }],
    savedAtMs: Date.now(),
  },
  {
    key: "seed::nodes",
    query: "nodos ecosistema sistemobile sxcaner",
    tab: "nodes",
    answer:
      "Nodos principales del ecosistema en caché local:\n• WWsmobile — https://wwsmobile.ai.studio\n• MSN Correo Digital — https://msn-digital.ai.studio\n• SXcore AI SDK — https://scanrgeminymetastudio-269350978225.us-east1.run.app/\n• sxcaner.company — https://sxcaner.company",
    sources: [
      { title: "WWsmobile", uri: "https://wwsmobile.ai.studio" },
      { title: "MSN Correo Digital", uri: "https://msn-digital.ai.studio" },
      { title: "sxcaner.company", uri: "https://sxcaner.company" },
    ],
    savedAtMs: Date.now(),
  },
  {
    key: "seed::finance",
    query: "finanzas divisas bolsa mercados",
    tab: "finance",
    answer:
      "En modo sin conexión (Brown/WELFT), no es posible consultar cotizaciones bursátiles en vivo. Apenas se recupere señal Wi-Fi o datos, la búsqueda obtendrá precios actualizados de USD/MXN, índices y reportes desde Google Finanzas y Banxico.",
    sources: [
      { title: "Google Finanzas", uri: "https://www.google.com/finance" },
      { title: "Banxico", uri: "https://www.banxico.org.mx" },
    ],
    savedAtMs: Date.now(),
  },
];

function makeCacheKey(query: string, tab: SearchCategoryTab, lang: string): string {
  return `${tab}::${lang.toLowerCase()}::${query.trim().toLowerCase()}`;
}

function readOfflineStore(): OfflineKnowledgeEntry[] {
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return [...SEED_OFFLINE_KNOWLEDGE];
    const parsed = JSON.parse(raw) as OfflineKnowledgeEntry[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...SEED_OFFLINE_KNOWLEDGE];
    return parsed;
  } catch {
    return [...SEED_OFFLINE_KNOWLEDGE];
  }
}

function writeOfflineStore(entries: OfflineKnowledgeEntry[]): void {
  try {
    window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(entries.slice(0, MAX_OFFLINE_ENTRIES)));
  } catch {
    // Ignore storage quota errors
  }
}

export function cacheResultInRamAndDisk(
  query: string,
  tab: SearchCategoryTab,
  language: string,
  data: SearchResponseData,
  isPrivate: boolean
): void {
  if (isPrivate) return;
  const key = makeCacheKey(query, tab, language);
  const entry: OfflineKnowledgeEntry = {
    key,
    query: query.trim(),
    tab,
    answer: data.answer,
    sources: data.sources,
    savedAtMs: Date.now(),
  };

  // Refresh LRU position in RAM
  if (ramSearchCache.has(key)) {
    ramSearchCache.delete(key);
  }
  ramSearchCache.set(key, entry);
  if (ramSearchCache.size > MAX_RAM_ENTRIES) {
    const oldestKey = ramSearchCache.keys().next().value;
    if (oldestKey) ramSearchCache.delete(oldestKey);
  }

  // Persist to Brown/WELFT offline store
  const current = readOfflineStore().filter((item) => item.key !== key);
  writeOfflineStore([entry, ...current]);
}

export function lookupRamCache(
  query: string,
  tab: SearchCategoryTab,
  language: string
): OfflineKnowledgeEntry | null {
  const t0 = performance.now();
  const key = makeCacheKey(query, tab, language);
  const hit = ramSearchCache.get(key) || null;
  if (hit) {
    ramSearchCache.delete(key);
    ramSearchCache.set(key, hit);
    ramHits += 1;
  } else {
    ramMisses += 1;
  }
  lastLookupMs = Math.max(0.1, Math.round((performance.now() - t0) * 100) / 100);
  return hit;
}

export function searchOfflineBrownWelft(
  query: string,
  tab: SearchCategoryTab
): OfflineKnowledgeEntry | null {
  const t0 = performance.now();
  const qLower = query.trim().toLowerCase();
  const tokens = qLower.split(/\s+/).filter((t) => t.length >= 2);
  const store = [...Array.from(ramSearchCache.values()), ...readOfflineStore()];

  let best: OfflineKnowledgeEntry | null = null;
  let bestScore = 0;

  for (const item of store) {
    const haystack = `${item.query} ${item.answer}`.toLowerCase();
    let score = 0;
    if (item.tab === tab) score += 2;
    if (item.query.toLowerCase() === qLower) score += 10;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  lastLookupMs = Math.max(0.1, Math.round((performance.now() - t0) * 100) / 100);
  if (best && bestScore >= 2) {
    return best;
  }
  return null;
}

export function getRamPerformanceStats(): RamPerformanceStats {
  const totalLookups = ramHits + ramMisses;
  const offlineEntries = readOfflineStore().length;
  const perfMem = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
  const heapUsedMb =
    perfMem && typeof perfMem.usedJSHeapSize === "number"
      ? Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10
      : null;

  return {
    ramEntries: ramSearchCache.size,
    maxRamEntries: MAX_RAM_ENTRIES,
    hits: ramHits,
    misses: ramMisses,
    hitRatePercent: totalLookups > 0 ? Math.round((ramHits / totalLookups) * 100) : 100,
    lastLookupMs,
    offlineEntries,
    heapUsedMb,
  };
}

export function readOptionPageHistory(): OptionPageHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(OPTION_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OptionPageHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendOptionPageHistory(
  entry: Omit<OptionPageHistoryEntry, "id" | "visitedAt" | "timestampMs">,
  isPrivate: boolean
): OptionPageHistoryEntry[] {
  if (isPrivate) return readOptionPageHistory();
  const now = new Date();
  const next: OptionPageHistoryEntry = {
    ...entry,
    id: `opt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    visitedAt: now.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
    timestampMs: now.getTime(),
  };
  const current = readOptionPageHistory().filter((h) => !(h.url === entry.url && h.title === entry.title));
  const updated = [next, ...current].slice(0, MAX_HISTORY_ENTRIES);
  try {
    window.localStorage.setItem(OPTION_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearOptionPageHistory(): OptionPageHistoryEntry[] {
  try {
    window.localStorage.removeItem(OPTION_HISTORY_KEY);
  } catch {
    // Ignore
  }
  return [];
}

export function clearRamCache(): void {
  ramSearchCache.clear();
  ramHits = 0;
  ramMisses = 0;
  lastLookupMs = 0;
}
