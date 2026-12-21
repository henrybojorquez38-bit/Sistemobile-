/**
 * Normalizes accents/case and expands common Spanish/English ecosystem synonyms
 * so internal door filtering finds expected doors for queries like
 * "Blue", "estudio", "privado", "IA", "suscripcion", "nube", etc.
 */

const SYNONYM_GROUPS: ReadonlyArray<readonly string[]> = [
  ["blue", "sistemobile", "sistemobile blue", "inc", "inicio", "plataforma"],
  ["estudio", "studio", "studios", "taller", "builder", "constructor", "codigo", "code", "dev"],
  ["privado", "privada", "private", "incognito", "welft", "sxwelft", "skanerai", "local", "seguridad", "proteccion"],
  ["ia", "ai", "inteligencia", "asistente", "agente", "musa", "minomus", "gemini", "gia", "aihub", "arxiv"],
  ["suscripcion", "subscripcion", "subscription", "pago", "mpago", "mercado pago", "plan", "minomus"],
  ["nube", "cloud", "dc", "datos", "memoria", "sync", "sincronizacion"],
  ["camara", "camera", "lens", "ocr", "escaneo", "foto", "imagen"],
  ["bot", "bots", "aeropuerto", "chatld", "sai", "agente"],
  ["navegador", "browser", "browsers", "gameta", "web", "buscar", "search", "duckduckgo", "google"],
  ["correo", "email", "mail", "msn", "mensajes", "wwsmobile", "whatsapp"],
  ["billetera", "wallet", "demo", "saldo"],
  ["ajustes", "settings", "configuracion", "idioma", "tema", "estilo", "estilos"],
  ["libro", "libros", "book", "wwbook", "scanerbook", "pdf"],
];

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function expandQueryTerms(rawQuery: string): string[] {
  const clean = normalizeText(rawQuery);
  if (!clean) return [];
  const terms = new Set<string>([clean]);

  for (const token of clean.split(/\s+/)) {
    if (!token) continue;
    terms.add(token);
    for (const group of SYNONYM_GROUPS) {
      if (group.some((g) => g === token || g.includes(token) || (token.length >= 3 && token.includes(g)))) {
        for (const syn of group) {
          terms.add(syn);
        }
      }
    }
  }
  return Array.from(terms);
}

export function matchesDoorQuery(haystackRaw: string, rawQuery: string): boolean {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) return false;
  const haystack = normalizeText(haystackRaw);

  if (haystack.includes(normalizedQuery)) return true;

  const terms = expandQueryTerms(normalizedQuery);
  return terms.some((term) => term.length >= 2 && haystack.includes(term));
}
