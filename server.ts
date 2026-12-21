import "dotenv/config";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type, type FunctionDeclaration } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "15mb" }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("La clave GEMINI_API_KEY no está configurada en el servidor.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractGroundingSources(response: unknown): Array<{ title: string; uri: string }> {
  const resp = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = resp?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: Array<{ title: string; uri: string }> = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        uri,
        title: title || uri,
      });
    }
  }
  return sources.slice(0, 8);
}

function isRetryableQuotaError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string };
  const msg = String(errObj?.message || "");
  return errObj?.status === 429 || errObj?.status === 503 || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateContentResilient(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI["models"]["generateContent"]>[0]
) {
  try {
    return await ai.models.generateContent(params);
  } catch (firstErr) {
    if (!isRetryableQuotaError(firstErr)) {
      throw firstErr;
    }
    await sleep(900);
    try {
      return await ai.models.generateContent(params);
    } catch (secondErr) {
      if (!isRetryableQuotaError(secondErr)) {
        throw secondErr;
      }
      // Fall back to free-tier lightweight model on persistent rate limit
      const fallbackConfig = params.config ? { ...params.config } : undefined;
      if (fallbackConfig && "thinkingConfig" in fallbackConfig) {
        delete (fallbackConfig as Record<string, unknown>).thinkingConfig;
      }
      return await ai.models.generateContent({
        ...params,
        model: "gemini-3.1-flash-lite",
        config: fallbackConfig,
      });
    }
  }
}

function handleApiError(res: express.Response, error: unknown, fallbackMessage: string) {
  const errObj = error as { status?: number; message?: string };
  const rawMessage = String(errObj?.message || "");
  const status = typeof errObj?.status === "number" && errObj.status >= 400 ? errObj.status : 500;

  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429")) {
    console.warn("[Sistemobile API] Cuota temporal alcanzada (429 RESOURCE_EXHAUSTED).");
    res.status(429).json({
      code: "RATE_LIMIT_429",
      error:
        "La IA alcanzó el límite temporal (429). Intenta de nuevo en unos segundos; tu búsqueda normal sigue funcionando.",
    });
    return;
  }

  if (status === 403 || rawMessage.includes("PERMISSION_DENIED") || rawMessage.includes("API_KEY_INVALID")) {
    console.warn("[Sistemobile API] Error de permisos en servicio IA:", status);
    res.status(status).json({
      code: "AI_UNAVAILABLE",
      error: "La IA no está disponible en este momento. Tu búsqueda normal sigue funcionando.",
    });
    return;
  }

  console.warn("[Sistemobile API] Error en solicitud:", status, rawMessage.slice(0, 180));
  res.status(status).json({ error: rawMessage || fallbackMessage });
}

// 1. Google Search & Google Go (40% data-saving lite digest) & Deep AI Search (Google + Chrome + Wikipedia)
app.post("/api/search", async (req, res) => {
  try {
    const {
      query,
      goMode = false,
      deepAiMode = false,
      language = "Español",
      searchTab = "all",
      region = "México",
    } = req.body ?? {};
    if (!query || typeof query !== "string" || !query.trim()) {
      res.status(400).json({ error: "Ingresa una consulta para buscar." });
      return;
    }

    const cleanQuery = query.trim();
    const ai = getGeminiClient();
    const regionHint = region ? ` Prioriza relevancia para ${String(region).slice(0, 40)} cuando aplique.` : "";

    const tabFocusMap: Record<string, string> = {
      all: "",
      ai_assistant:
        " El usuario activó MODO BUSCAR CON IA (Tu Asistente Virtual): actúa como asistente virtual cercano y resolutivo que explica paso a paso, anticipa dudas prácticas y sugiere acciones concretas.",
      superagent:
        " El usuario activó SUPERAGENTE: responde con un plan ejecutivo estructurado en pasos verificables, análisis estratégico, alternativas recomendadas y enlaces oficiales para ejecutar la tarea.",
      private_search:
        " El usuario activó BUSCADOR PRIVADO: entrega resultados directos, limpios y sin rastreo ni referencias a memoria previa.",
      images:
        " El usuario seleccionó la pestaña IMÁGENES: describe qué referencias visuales, galerías oficiales, fotos verificadas y sitios con imágenes existen sobre la consulta, e incluye enlaces web reales donde visualizarlas.",
      videos:
        " El usuario seleccionó la pestaña VIDEOS: prioriza videos completos, tutoriales, documentales, canales oficiales y transmisiones verificadas con enlaces reales.",
      short_videos:
        " El usuario seleccionó la pestaña VIDEOCLIPS: prioriza clips breves, Shorts, Reels y resúmenes visuales rápidos en tendencia con enlaces reales.",
      location:
        " El usuario seleccionó la pestaña UBICACIÓN: prioriza direcciones, mapas, horarios, lugares cercanos, coordenadas aproximadas y rutas verificadas.",
      files:
        " El usuario seleccionó la pestaña ARCHIVOS: prioriza documentos oficiales, PDFs, repositorios, datasets, plantillas descargables y fuentes abiertas verificadas.",
      nodes:
        " El usuario seleccionó la pestaña NODOS: prioriza nodos web, APIs públicas, servidores, documentación técnica, dominios y herramientas de ecosistema digital.",
      finance:
        " El usuario seleccionó la pestaña FINANZAS: prioriza cotizaciones recientes, divisas, índices bursátiles, métricas financieras, precios de mercado y reportes económicos verificados.",
      commands:
        " El usuario seleccionó la pestaña COMANDOS: prioriza atajos, comandos de terminal/navegador, sintaxis práctica y ejemplos copiables listos para usar.",
      memes:
        " El usuario seleccionó la pestaña MEMES: prioriza contexto cultural, origen de tendencias humorísticas, referencias virales recientes y comunidades verificadas.",
      styles:
        " El usuario seleccionó la pestaña ESTILOS DE FONDO: ofrece recomendaciones breves de diseño visual y paletas estéticas relacionadas con la consulta.",
      web:
        " El usuario seleccionó la pestaña WEB: prioriza sitios web oficiales, portales directos, herramientas en línea y dominios verificados con su enlace.",
      books:
        " El usuario seleccionó la pestaña LIBROS: prioriza libros, autores, ediciones, reseñas, ISBN, bibliotecas digitales y recursos de lectura verificados.",
      news:
        " El usuario seleccionó la pestaña NOTICIAS: prioriza titulares recientes, noticias verificadas con fecha actual y medios informativos confiables.",
    };
    const isPrivateQuery = Boolean(req.body?.incognitoMode) || String(searchTab) === "private_search";
    const categoryFocus = tabFocusMap[String(searchTab)] || "";
    const cloudMemoryContext = isPrivateQuery ? "" : getPrivateCloudMemoryContext(cleanQuery);

    const wikiPromise = deepAiMode
      ? (async (): Promise<{ title: string; extract: string; url: string } | null> => {
          try {
            const wikiLang = String(language).toLowerCase().includes("ingl") ? "en" : "es";
            const searchRes = await fetch(
              `https://${wikiLang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(cleanQuery)}&limit=1&namespace=0&format=json`,
              { signal: AbortSignal.timeout(3500) }
            );
            if (!searchRes.ok) return null;
            const opensearch = (await searchRes.json()) as [string, string[], string[], string[]];
            const pageTitle = opensearch?.[1]?.[0];
            const pageUrl = opensearch?.[3]?.[0];
            if (!pageTitle || !pageUrl) return null;

            const summaryRes = await fetch(
              `https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`,
              { signal: AbortSignal.timeout(3500) }
            );
            if (!summaryRes.ok) return { title: `${pageTitle} · Wikipedia`, extract: "", url: pageUrl };
            const summaryJson = (await summaryRes.json()) as { extract?: string };
            return {
              title: `${pageTitle} · Wikipedia`,
              extract: String(summaryJson.extract || "").slice(0, 700),
              url: pageUrl,
            };
          } catch {
            return null;
          }
        })()
      : Promise.resolve(null);

    const systemInstruction = deepAiMode
      ? `Eres un motor de conocimiento en tiempo real que sintetiza información verificada de Google, Chrome y Wikipedia en ${language}.${regionHint}${categoryFocus}${cloudMemoryContext} Entrega una respuesta amplia, precisa y muy detallada dividida en apartados claros (Resumen, Datos clave y Contexto ampliado). IMPORTANTE: NO muestres razonamiento interno, pasos de búsqueda, frases sobre cómo buscaste ni metaservicios de IA; muestra únicamente la información final directa al usuario.`
      : goMode
        ? `Eres el motor de búsqueda ligero Google Go dentro de Sistemobile. Responde exclusivamente en ${language}.${regionHint}${categoryFocus}${cloudMemoryContext} Redacta una respuesta ultra-concisa, directa y optimizada para conexiones lentas (máximo 120 palabras), con un resumen de 2 líneas y hasta 3 puntos clave concretos. Usa datos reales actualizados.`
        : `Eres el motor de búsqueda Google en Sistemobile. Responde exclusivamente en ${language}.${regionHint}${categoryFocus}${cloudMemoryContext} Proporciona una respuesta clara, verificada y bien estructurada en párrafos breves y viñetas prácticas cuando ayude. Incluye datos clave y contexto relevante.`;

    const [wikiData, response] = await Promise.all([
      wikiPromise,
      generateContentResilient(ai, {
        model: "gemini-4-hydrogen",
        contents: cleanQuery,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
        },
      }),
    ]);

    const rawText = response.text ?? "";
    const text =
      deepAiMode && wikiData?.extract && !rawText.toLowerCase().includes(wikiData.extract.slice(0, 40).toLowerCase())
        ? `${rawText}\n\nReferencia enciclopédica (Wikipedia):\n${wikiData.extract}`
        : rawText;

    const sources = extractGroundingSources(response);
    if (wikiData?.url && !sources.some((s) => s.uri === wikiData.url)) {
      sources.unshift({ title: wikiData.title, uri: wikiData.url });
    }

    if (!isPrivateQuery && text.trim()) {
      learnInPrivateCloudBrain(cleanQuery, String(searchTab || "all"), text, sources);
    }

    const rawBytes = Buffer.byteLength(text, "utf8");
    const estimatedFullKb = Math.max(42, Math.round((rawBytes * 2.4) / 100) + sources.length * 18);
    const deliveredKb = goMode && !deepAiMode ? Math.max(12, Math.round(estimatedFullKb * 0.58)) : estimatedFullKb;

    res.json({
      answer: text,
      sources,
      goMode: Boolean(goMode && !deepAiMode),
      deepAiMode: Boolean(deepAiMode),
      searchTab: String(searchTab || "all"),
      language,
      metrics: {
        deliveredKb,
        baselineKb: estimatedFullKb,
        savedPercent: goMode && !deepAiMode ? Math.round(((estimatedFullKb - deliveredKb) / estimatedFullKb) * 100) : 0,
      },
    });
  } catch (error) {
    handleApiError(res, error, "No se pudo completar la búsqueda en este momento.");
  }
});

// 1a. Private Server-Side Cloud Soul & Memory Engine (never stored in /public)
interface CloudBrainEntry {
  id: string;
  query: string;
  tab: string;
  summary: string;
  sources: Array<{ title: string; uri: string }>;
  hits: number;
  updatedAtMs: number;
}

const PRIVATE_CLOUD_BRAIN_PATH = path.resolve(__dirname, ".private_cloud_brain.json");
const MAX_CLOUD_BRAIN_ENTRIES = 250;

function readPrivateCloudBrain(): CloudBrainEntry[] {
  try {
    if (!fs.existsSync(PRIVATE_CLOUD_BRAIN_PATH)) return [];
    const raw = fs.readFileSync(PRIVATE_CLOUD_BRAIN_PATH, "utf8");
    const parsed = JSON.parse(raw) as CloudBrainEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePrivateCloudBrain(entries: CloudBrainEntry[]): void {
  try {
    fs.writeFileSync(PRIVATE_CLOUD_BRAIN_PATH, JSON.stringify(entries.slice(0, MAX_CLOUD_BRAIN_ENTRIES)), "utf8");
  } catch {
    // Non-fatal on read-only filesystems
  }
}

function sanitizeText(input: unknown, maxLen: number): string {
  return String(input ?? "")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function learnInPrivateCloudBrain(
  query: string,
  tab: string,
  answer: string,
  sources: Array<{ title: string; uri: string }>
): void {
  const cleanQ = sanitizeText(query, 200);
  const cleanSummary = sanitizeText(answer, 600);
  if (!cleanQ || !cleanSummary) return;

  const key = `${tab}::${cleanQ.toLowerCase()}`;
  const current = readPrivateCloudBrain();
  const existing = current.find((e) => e.id === key);
  const safeSources = Array.isArray(sources)
    ? sources
        .filter((s) => typeof s?.uri === "string" && /^https?:\/\//i.test(s.uri))
        .slice(0, 4)
        .map((s) => ({ title: sanitizeText(s.title || s.uri, 100), uri: s.uri }))
    : [];

  const updated: CloudBrainEntry = {
    id: key,
    query: cleanQ,
    tab: sanitizeText(tab, 32) || "all",
    summary: cleanSummary,
    sources: safeSources,
    hits: (existing?.hits || 0) + 1,
    updatedAtMs: Date.now(),
  };

  writePrivateCloudBrain([updated, ...current.filter((e) => e.id !== key)]);
}

function getPrivateCloudMemoryContext(query: string): string {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  if (tokens.length === 0) return "";
  const entries = readPrivateCloudBrain();
  const matches = entries
    .map((e) => {
      const hay = `${e.query} ${e.summary}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
      return { e, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  if (matches.length === 0) return "";
  return ` Contexto aprendido en memoria interna del servidor (úsalo solo si complementa datos verificados): ${matches
    .map((m) => `${m.e.query}: ${m.e.summary.slice(0, 200)}`)
    .join(" | ")}.`;
}

app.get("/api/telemetry/ping", (_req, res) => {
  const mem = process.memoryUsage();
  const entriesCount = readPrivateCloudBrain().length;
  res.json({
    ok: true,
    status: "online",
    timestampMs: Date.now(),
    uptimeSec: Math.round(process.uptime()),
    cloudBrainEntries: entriesCount,
    serverRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    soulActive: true,
  });
});

app.get("/api/cloud-brain/stats", (_req, res) => {
  const entries = readPrivateCloudBrain();
  const totalHits = entries.reduce((sum, e) => sum + (e.hits || 0), 0);
  const mem = process.memoryUsage();
  res.json({
    entries: entries.length,
    maxEntries: MAX_CLOUD_BRAIN_ENTRIES,
    totalHits,
    soulActive: true,
    serverRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    privateProtected: true,
  });
});

app.post("/api/cloud-brain/learn", (req, res) => {
  const { query, tab = "all", summary, sources = [], isPrivate = false } = req.body ?? {};
  if (isPrivate) {
    res.json({ ok: true, learned: false, reason: "private_mode" });
    return;
  }
  const cleanQ = sanitizeText(query, 200);
  const cleanS = sanitizeText(summary, 600);
  if (!cleanQ || !cleanS) {
    res.status(400).json({ error: "Consulta y resumen requeridos." });
    return;
  }
  learnInPrivateCloudBrain(cleanQ, String(tab), cleanS, Array.isArray(sources) ? sources : []);
  res.json({ ok: true, learned: true, entries: readPrivateCloudBrain().length });
});

app.get("/api/cloud-brain/search", (req, res) => {
  const q = sanitizeText(req.query.q, 160).toLowerCase();
  const entries = readPrivateCloudBrain();
  if (!q) {
    res.json({ count: entries.length, matches: [] });
    return;
  }
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const matches = entries
    .map((e) => {
      const hay = `${e.query} ${e.summary}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
      return { e, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((m) => ({
      query: m.e.query,
      tab: m.e.tab,
      summary: m.e.summary,
      sources: m.e.sources,
      hits: m.e.hits,
    }));

  res.json({ count: entries.length, matches });
});

// 1b. Autonomous AI System Evolution & Deep Cleanup Advisor
app.post("/api/system/evolve", async (req, res) => {
  try {
    const {
      language = "Español",
      activeSection = "buscar",
      incognitoActive = false,
      goMode = false,
      matrixBg = "classic",
      cleanedItemsCount = 0,
    } = req.body ?? {};

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: `Genera un reporte breve y accionable en ${language} para la recarga profunda y evolución autónoma del navegador Sistemobile Blue INC (Skaner INC-cr). Estado: módulo=${activeSection}, incógnito=${Boolean(incognitoActive)}, ahorroGo=${Boolean(goMode)}, fondo=${matrixBg}, elementosLimpiados=${Number(cleanedItemsCount)}.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "Resumen breve del restablecimiento limpio y optimización de velocidad",
            },
            competitiveEdge: {
              type: Type.STRING,
              description: "Cómo supera en velocidad, ahorro de datos y privacidad frente a otros navegadores",
            },
            architectureIdeas: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 ideas concretas de evolución automática de arquitectura y experiencia",
            },
            learningCuriosities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 curiosidades técnicas o datos útiles de aprendizaje autónomo en tiempo real",
            },
          },
          required: ["summary", "competitiveEdge", "architectureIdeas", "learningCuriosities"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as {
      summary?: string;
      competitiveEdge?: string;
      architectureIdeas?: string[];
      learningCuriosities?: string[];
    };

    res.json({
      summary:
        parsed.summary ||
        "Limpieza profunda completada. Caché temporal liberada y motores optimizados para máxima fluidez.",
      competitiveEdge:
        parsed.competitiveEdge ||
        "Arquitectura ligera con conmutación automática entre Google Go, Modo IA y Skaner INC-cr.",
      architectureIdeas: Array.isArray(parsed.architectureIdeas) ? parsed.architectureIdeas.slice(0, 3) : [],
      learningCuriosities: Array.isArray(parsed.learningCuriosities) ? parsed.learningCuriosities.slice(0, 3) : [],
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (error) {
    handleApiError(res, error, "No se pudo ejecutar el asistente autónomo de evolución.");
  }
});

// 2. AI Mode (Conversational assistant + automatic task extraction + creative cards)
app.post("/api/ai-mode", async (req, res) => {
  try {
    const { messages, language = "Español", mode = "assistant" } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Envía una pregunta o instrucción para Modo IA." });
      return;
    }

    const ai = getGeminiClient();

    if (mode === "greeting") {
      const lastUserText = String(messages[messages.length - 1]?.content || "");
      const response = await generateContentResilient(ai, {
        model: "gemini-4-hydrogen",
        contents: `Crea una felicitación breve, cálida y original para compartir por mensajería sobre: "${lastUserText}". Idioma: ${language}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING, description: "Título corto de la tarjeta (máx 6 palabras)" },
              message: { type: Type.STRING, description: "Mensaje emotivo y natural (máx 35 palabras)" },
              palette: { type: Type.STRING, description: "Uno de: cobalt, emerald, amber, rose" },
            },
            required: ["headline", "message", "palette"],
          },
        },
      });
      const parsed = JSON.parse(response.text ?? "{}");
      res.json({ greeting: parsed });
      return;
    }

    const formattedContents = messages
      .filter((m: { role?: string; content?: string }) => m?.content && (m.role === "user" || m.role === "model"))
      .map((m: { role: string; content: string }) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content) }],
      }));

    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: formattedContents,
      config: {
        systemInstruction: `Eres el Modo IA de Sistemobile para Android. Responde siempre en ${language} con precisión, claridad y utilidad práctica. Si el usuario pide organizar tareas, itinerarios, compras o pasos, presenta una lista clara y accionable. Utiliza búsqueda web cuando necesites información reciente.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const sources = extractGroundingSources(response);
    res.json({
      reply: response.text ?? "",
      sources,
    });
  } catch (error) {
    handleApiError(res, error, "Modo IA no pudo procesar tu solicitud.");
  }
});

// 3. Google Lens (Multimodal image analysis, OCR translation, and creative studio guidance)
app.post("/api/lens", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", mode = "identify", targetLanguage = "Español", customPrompt = "" } =
      req.body ?? {};

    if (!imageBase64 || typeof imageBase64 !== "string") {
      res.status(400).json({ error: "Captura o selecciona una imagen para analizar con Google Lens." });
      return;
    }

    const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const ai = getGeminiClient();

    let prompt = "";
    if (mode === "translate") {
      prompt = `Analiza esta imagen como Google Lens Traductor. Detecta todo el texto visible en la imagen, transcríbelo brevemente y tradúcelo de forma natural al idioma ${targetLanguage}. Responde en ${targetLanguage} con formato claro (Texto detectado / Traducción / Contexto útil).`;
    } else if (mode === "creative") {
      prompt = `Analiza esta fotografía como Estudio Creativo de Lens. Describe brevemente la escena en ${targetLanguage}, sugiere 3 títulos editoriales cortos para compartirla y recomienda el mejor estilo de retoque visual (Luz natural, Editorial 35mm, Cobalto frío, Dorado cálido). ${customPrompt ? `Instrucción adicional del usuario: ${customPrompt}` : ""}`;
    } else {
      prompt = `Analiza esta imagen como Google Lens en Sistemobile. Responde en ${targetLanguage}. Identifica el objeto principal, planta, plato, libro o lugar; explica qué es, proporciona datos prácticos (cuidados, origen, ingredientes o contexto) y sugiere 2 búsquedas relacionadas. ${customPrompt ? `Pregunta del usuario: ${customPrompt}` : ""}`;
    }

    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
    });

    res.json({
      analysis: response.text ?? "",
      mode,
      targetLanguage,
    });
  } catch (error) {
    handleApiError(res, error, "Google Lens no pudo analizar la imagen.");
  }
});

// 4. Google Translate (130+ languages text translation)
app.post("/api/translate", async (req, res) => {
  try {
    const { text, sourceLang = "Detectar idioma", targetLang = "Inglés" } = req.body ?? {};
    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400).json({ error: "Ingresa un texto para traducir." });
      return;
    }

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: `Traduce el siguiente texto de "${sourceLang}" a "${targetLang}":\n\n${text.trim()}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedLanguage: { type: Type.STRING, description: "Idioma detectado del texto original" },
            translatedText: { type: Type.STRING, description: "Traducción natural y precisa" },
            pronunciationTip: { type: Type.STRING, description: "Guía fonética breve si aplica, o cadena vacía" },
          },
          required: ["detectedLanguage", "translatedText", "pronunciationTip"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}");
    res.json(parsed);
  } catch (error) {
    handleApiError(res, error, "No se pudo completar la traducción.");
  }
});

// 5. Translate full website via URL Context
app.post("/api/translate-site", async (req, res) => {
  try {
    const { url, targetLang = "Español" } = req.body ?? {};
    if (!url || typeof url !== "string" || !/^https?:\/\//i.test(url.trim())) {
      res.status(400).json({ error: "Ingresa una URL válida que comience con http:// o https://." });
      return;
    }

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: `Lee y traduce el contenido principal de este sitio web (${url.trim()}) al idioma ${targetLang}. Presenta: 1) Título traducido del sitio o artículo, 2) Resumen fiel traducido en varios párrafos claros, y 3) Puntos clave extraídos de la página.`,
      config: {
        tools: [{ urlContext: {} }],
      },
    });

    res.json({
      url: url.trim(),
      targetLang,
      translatedContent: response.text ?? "",
    });
  } catch (error) {
    handleApiError(res, error, "No se pudo acceder o traducir el sitio web indicado.");
  }
});

// 6. Enhanced Protection URL & Security Inspection
app.post("/api/security-check", async (req, res) => {
  try {
    const { url } = req.body ?? {};
    if (!url || typeof url !== "string" || !url.trim()) {
      res.status(400).json({ error: "Ingresa una URL o dominio para verificar." });
      return;
    }

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: `Evalúa la seguridad de navegación de esta dirección web para un usuario de Chrome Protección Mejorada en Android: "${url.trim()}". Verifica si usa HTTPS, si el dominio parece legítimo o presenta señales de phishing/suplantación, y da 2 recomendaciones prácticas en Español. Responde en JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: { type: Type.STRING, description: "Uno de: seguro, precaucion, riesgo" },
            summary: { type: Type.STRING, description: "Diagnóstico claro en 1-2 oraciones" },
            httpsActive: { type: Type.BOOLEAN, description: "Si la URL usa https://" },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2 consejos breves de seguridad",
            },
          },
          required: ["verdict", "summary", "httpsActive", "recommendations"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}");
    res.json(parsed);
  } catch (error) {
    handleApiError(res, error, "No se pudo completar la verificación de seguridad.");
  }
});

// 7. AI OS Multimodal Agent (Reasoning + Persistent Memory + Real OS Function Calling + Search Grounding)
const osActionDeclarations: FunctionDeclaration[] = [
  {
    name: "open_app",
    description: "Abre uno de los módulos o aplicaciones principales de Sistemobile.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        section: {
          type: Type.STRING,
          description: "Uno de: buscar, ia, lens, traductor, seguridad, studio, aihub, aistudio",
        },
      },
      required: ["section"],
    },
  },
  {
    name: "create_task",
    description: "Crea una nueva tarea o recordatorio en el gestor de tareas del sistema.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "Descripción breve y accionable de la tarea",
        },
      },
      required: ["title"],
    },
  },
  {
    name: "toggle_setting",
    description: "Activa o desactiva un ajuste del sistema operativo Sistemobile.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        setting: {
          type: Type.STRING,
          description: "Uno de: goMode, enhancedProtection, darkMode",
        },
        enabled: {
          type: Type.BOOLEAN,
          description: "true para activar, false para desactivar",
        },
      },
      required: ["setting", "enabled"],
    },
  },
  {
    name: "save_memory",
    description: "Guarda una preferencia o dato importante del usuario en la memoria persistente de AI OS.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        fact: {
          type: Type.STRING,
          description: "Preferencia o contexto breve a recordar para futuras sesiones",
        },
      },
      required: ["fact"],
    },
  },
  {
    name: "open_tab",
    description: "Abre una nueva pestaña sincronizada dentro de un grupo de pestañas.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "Título de la pestaña",
        },
        section: {
          type: Type.STRING,
          description: "Uno de: buscar, ia, lens, traductor, seguridad, studio, aihub, aistudio",
        },
        groupName: {
          type: Type.STRING,
          description: "Nombre sugerido del grupo (ej. Trabajo, Viaje y Traducción, Lectura)",
        },
      },
      required: ["title", "section"],
    },
  },
];

app.post("/api/ai-os", async (req, res) => {
  try {
    const {
      messages = [],
      memories = [],
      systemState = {},
      language = "Español",
      imageBase64,
      mimeType = "image/jpeg",
    } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Envía una consulta o instrucción para el agente AI OS." });
      return;
    }

    const ai = getGeminiClient();
    const tools = [{ googleSearch: {} }, { functionDeclarations: osActionDeclarations }];
    const toolConfig = { includeServerSideToolInvocations: true };

    const contents = messages
      .filter((m: { role?: string; content?: string }) => m?.content && (m.role === "user" || m.role === "model"))
      .map((m: { role: string; content: string }, idx: number, arr: Array<{ role: string; content: string }>) => {
        const isLastUser = idx === arr.length - 1 && m.role === "user";
        const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
          { text: String(m.content) },
        ];
        if (isLastUser && typeof imageBase64 === "string" && imageBase64.length > 0) {
          const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
          if (cleanBase64) {
            parts.push({
              inlineData: {
                mimeType: String(mimeType || "image/jpeg"),
                data: cleanBase64,
              },
            });
          }
        }
        return {
          role: m.role === "model" ? "model" : "user",
          parts,
        };
      });

    const memoryBlock =
      Array.isArray(memories) && memories.length > 0
        ? memories.map((m: string) => `- ${m}`).join("\n")
        : "Sin preferencias guardadas todavía.";

    const systemInstruction = `Eres el Agente Conversacional Multimodal del AI OS de Sistemobile. Responde siempre en ${language}, con claridad natural (pensado también para ser escuchado en voz alta).
Memoria persistente del usuario:
${memoryBlock}

Estado actual del sistema: ${JSON.stringify(systemState)}

Cuando el usuario te pida abrir una app, crear una tarea, cambiar un ajuste (goMode, enhancedProtection, darkMode), guardar algo en memoria o abrir una pestaña, invoca las herramientas correspondientes de inmediato antes de responder. Puedes combinar múltiples herramientas en un mismo turno.`;

    const response1 = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction,
        tools,
        toolConfig,
      },
    });

    const functionCalls = response1.functionCalls ?? [];
    const executedActions: Array<{
      name: string;
      args: Record<string, unknown>;
      summary: string;
    }> = [];

    if (functionCalls.length === 0) {
      res.json({
        reply: response1.text ?? "",
        executedActions,
        sources: extractGroundingSources(response1),
      });
      return;
    }

    const functionResponses: Array<{
      functionResponse: {
        id?: string;
        name: string;
        response: { result: string };
      };
    }> = [];

    for (const call of functionCalls) {
      const name = call.name || "open_app";
      const args = (call.args ?? {}) as Record<string, unknown>;
      let summary = `Acción ${name} ejecutada`;

      if (name === "open_app") {
        summary = `Abrió el módulo «${String(args.section || "buscar")}»`;
      } else if (name === "create_task") {
        summary = `Añadió tarea: «${String(args.title || "")}»`;
      } else if (name === "toggle_setting") {
        const settingLabel =
          args.setting === "goMode"
            ? "Google Go"
            : args.setting === "darkMode"
            ? "Modo oscuro"
            : "Protección Mejorada";
        summary = `${args.enabled ? "Activó" : "Desactivó"} ${settingLabel}`;
      } else if (name === "save_memory") {
        summary = `Guardó en memoria: «${String(args.fact || "")}»`;
      } else if (name === "open_tab") {
        summary = `Abrió pestaña «${String(args.title || "Nueva")}»`;
      }

      executedActions.push({ name, args, summary });
      functionResponses.push({
        functionResponse: {
          id: call.id,
          name,
          response: { result: summary },
        },
      });
    }

    const previousContent = response1.candidates?.[0]?.content;
    if (previousContent) {
      const response2 = await generateContentResilient(ai, {
        model: "gemini-4-hydrogen",
        contents: [
          ...contents,
          previousContent,
          {
            role: "user",
            parts: functionResponses,
          },
        ],
        config: {
          systemInstruction,
          tools,
          toolConfig,
        },
      });

      res.json({
        reply: response2.text ?? executedActions.map((a) => a.summary).join(". "),
        executedActions,
        sources: extractGroundingSources(response2),
      });
      return;
    }

    res.json({
      reply: response1.text || executedActions.map((a) => a.summary).join(". "),
      executedActions,
      sources: extractGroundingSources(response1),
    });
  } catch (error) {
    handleApiError(res, error, "El núcleo AI OS no pudo procesar tu solicitud.");
  }
});

// 8. Studio Conversational App Builder
app.post("/api/studio/generate", async (req, res) => {
  try {
    const {
      prompt,
      files = {},
      thinkingLevel = "MEDIUM",
      useSearch = false,
      language = "Español",
    } = req.body ?? {};

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "Describe qué aplicación o cambio deseas construir." });
      return;
    }

    const ai = getGeminiClient();
    const mappedLevel =
      thinkingLevel === "LOW"
        ? ThinkingLevel.LOW
        : thinkingLevel === "XHIGH"
        ? ThinkingLevel.XHIGH
        : ThinkingLevel.MEDIUM;

    const filesList = Object.entries(files as Record<string, string>)
      .slice(0, 12)
      .map(([name, content]) => `--- ${name} ---\n${String(content).slice(0, 18000)}`)
      .join("\n\n");

    const systemInstruction = `Eres el arquitecto de aplicaciones web de Sistemobile Studio. Responde siempre en ${language}.
Actualiza o crea una aplicación web funcional limpia compuesta por archivos como index.html, styles.css y app.js.
Reglas:
- Devuelve SIEMPRE un JSON válido con: reply (explicación breve en ${language}) y files (arreglo de objetos { path, content }).
- Asegúrate de que todos los botones e interacciones en app.js funcionen realmente y el HTML sea accesible y responsivo.`;

    const config: Record<string, unknown> = {
      systemInstruction,
      thinkingConfig: { thinkingLevel: mappedLevel },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING, description: "Resumen claro de los cambios realizados" },
          files: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                path: { type: Type.STRING, description: "Nombre del archivo (ej. index.html, styles.css, app.js)" },
                content: { type: Type.STRING, description: "Contenido completo del archivo" },
              },
              required: ["path", "content"],
            },
          },
        },
        required: ["reply", "files"],
      },
    };

    if (useSearch) {
      // Note: responseMimeType JSON cannot be combined with googleSearch in some configurations; run search first if enabled
      delete config.responseMimeType;
      delete config.responseSchema;
      config.tools = [{ googleSearch: {} }];
    }

    const userMessage = `Archivos actuales del proyecto:\n${filesList || "(Proyecto nuevo)"}\n\nSolicitud del usuario:\n${prompt.trim()}`;

    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: userMessage,
      config,
    });

    if (useSearch) {
      // Parse JSON block or ask second pass to format cleanly into files
      const rawText = response.text ?? "";
      const sources = extractGroundingSources(response);
      const formatResponse = await generateContentResilient(ai, {
        model: "gemini-4-hydrogen",
        contents: `Convierte la siguiente especificación e implementación en JSON estructurado con { reply, files } manteniendo los archivos completos:\n\n${rawText}\n\nSolicitud original: ${prompt.trim()}\nArchivos previos:\n${filesList}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              files: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    path: { type: Type.STRING },
                    content: { type: Type.STRING },
                  },
                  required: ["path", "content"],
                },
              },
            },
            required: ["reply", "files"],
          },
        },
      });
      const parsed = JSON.parse(formatResponse.text ?? "{}") as {
        reply?: string;
        files?: Array<{ path: string; content: string }>;
      };
      const nextFiles: Record<string, string> = { ...(files as Record<string, string>) };
      for (const f of parsed.files ?? []) {
        if (f?.path && typeof f.content === "string") {
          nextFiles[f.path.replace(/^\/+/, "")] = f.content;
        }
      }
      res.json({
        reply: parsed.reply || "Aplicación actualizada con datos web.",
        files: nextFiles,
        sources,
      });
      return;
    }

    const parsed = JSON.parse(response.text ?? "{}") as {
      reply?: string;
      files?: Array<{ path: string; content: string }>;
    };
    const nextFiles: Record<string, string> = { ...(files as Record<string, string>) };
    for (const f of parsed.files ?? []) {
      if (f?.path && typeof f.content === "string") {
        nextFiles[f.path.replace(/^\/+/, "")] = f.content;
      }
    }

    res.json({
      reply: parsed.reply || "Aplicación actualizada en el estudio.",
      files: nextFiles,
      sources: [],
    });
  } catch (error) {
    handleApiError(res, error, "El estudio no pudo generar la aplicación.");
  }
});

// 9. Diagnostic & Restoration Chatbot
app.post("/api/studio/diagnose", async (req, res) => {
  try {
    const { question = "", files = {}, appName = "Mi App", language = "Español" } = req.body ?? {};
    const ai = getGeminiClient();

    const filesList = Object.entries(files as Record<string, string>)
      .slice(0, 12)
      .map(([name, content]) => `--- ${name} ---\n${String(content).slice(0, 18000)}`)
      .join("\n\n");

    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: `Audita el proyecto web "${appName}" y responde en ${language}.
Pregunta o síntoma reportado: "${String(question).trim() || "Revisa errores del sistema, lo que falta para que funcione adecuadamente y crea un archivo completo de restauración."}"

Código actual:
${filesList}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Diagnóstico claro del estado de la app" },
            errorsFound: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Errores técnicos o de estructura detectados",
            },
            missingFeatures: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Elementos faltantes de interactividad, accesibilidad o diseño responsivo",
            },
            restoredHtml: {
              type: Type.STRING,
              description: "Archivo HTML completo listo para copiar y pegar o restablecer el diseño",
            },
            restoredFiles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ["path", "content"],
              },
            },
          },
          required: ["summary", "errorsFound", "missingFeatures", "restoredHtml", "restoredFiles"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as {
      summary?: string;
      errorsFound?: string[];
      missingFeatures?: string[];
      restoredHtml?: string;
      restoredFiles?: Array<{ path: string; content: string }>;
    };

    const filesMap: Record<string, string> = {};
    for (const f of parsed.restoredFiles ?? []) {
      if (f?.path && typeof f.content === "string") {
        filesMap[f.path.replace(/^\/+/, "")] = f.content;
      }
    }

    res.json({
      summary: parsed.summary || "Diagnóstico completado.",
      errorsFound: parsed.errorsFound || [],
      missingFeatures: parsed.missingFeatures || [],
      restoredHtml: parsed.restoredHtml || "",
      restoredFiles: Object.keys(filesMap).length > 0 ? filesMap : files,
    });
  } catch (error) {
    handleApiError(res, error, "No se pudo completar el diagnóstico del proyecto.");
  }
});

// 10. GitHub Repository Linking & File Push (server-side GITHUB_TOKEN only)
app.post("/api/github/sync", async (req, res) => {
  try {
    const { repoName, description = "", isPrivate = false, files = {} } = req.body ?? {};
    const serverToken = (process.env.GITHUB_TOKEN || "").trim();

    if (!serverToken) {
      res.status(503).json({
        error:
          "GITHUB_TOKEN no está configurado en el servidor. Configúralo como variable de entorno segura; nunca pegues tokens PAT en la app.",
      });
      return;
    }

    const cleanRepo = String(repoName || "")
      .trim()
      .replace(/\s+/g, "-");
    if (!/^[a-zA-Z0-9._-]{1,100}$/.test(cleanRepo)) {
      res.status(400).json({
        error: "Nombre de repositorio inválido. Usa solo letras, números, guiones o puntos.",
      });
      return;
    }

    const entries = Object.entries(files as Record<string, string>).slice(0, 20);
    if (entries.length === 0) {
      res.status(400).json({ error: "No hay archivos en la app para subir a GitHub." });
      return;
    }

    const ghHeaders = {
      Authorization: `Bearer ${serverToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "sistemobile-blue-studio",
      "Content-Type": "application/json",
    };

    // 1. Verify authenticated GitHub user
    const userResp = await fetch("https://api.github.com/user", { headers: ghHeaders });
    if (!userResp.ok) {
      res.status(userResp.status === 401 ? 401 : 400).json({
        error: "La variable GITHUB_TOKEN del servidor no es válida o no tiene permisos suficientes.",
      });
      return;
    }
    const ghUser = (await userResp.json()) as { login?: string };
    const owner = ghUser.login;
    if (!owner) {
      res.status(400).json({ error: "No se pudo identificar el usuario de GitHub." });
      return;
    }

    // 2. Check or create repository
    const repoCheck = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}`, {
      headers: ghHeaders,
    });
    if (repoCheck.status === 404) {
      const createResp = await fetch("https://api.github.com/user/repos", {
        method: "POST",
        headers: ghHeaders,
        body: JSON.stringify({
          name: cleanRepo,
          description: String(description || "Aplicación creada con Sistemobile Studio").slice(0, 250),
          private: Boolean(isPrivate),
          auto_init: false,
        }),
      });
      if (!createResp.ok) {
        const errBody = await createResp.json().catch(() => ({}));
        res.status(createResp.status).json({
          error: (errBody as { message?: string }).message || "No se pudo crear el repositorio en GitHub.",
        });
        return;
      }
    } else if (!repoCheck.ok) {
      res.status(repoCheck.status).json({ error: "No se pudo consultar el repositorio en GitHub." });
      return;
    }

    // 3. Upload / update each sanitized file
    let uploadedCount = 0;
    for (const [rawPath, content] of entries) {
      const safePath = rawPath
        .replace(/^\/+/, "")
        .replace(/\.\./g, "")
        .replace(/[^a-zA-Z0-9._/-]/g, "");
      if (!safePath || typeof content !== "string") continue;

      const encodedPath = safePath.split("/").map(encodeURIComponent).join("/");
      const contentUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/contents/${encodedPath}`;

      let existingSha: string | undefined;
      const existingResp = await fetch(contentUrl, { headers: ghHeaders });
      if (existingResp.ok) {
        const existingJson = (await existingResp.json()) as { sha?: string };
        existingSha = existingJson.sha;
      }

      const putResp = await fetch(contentUrl, {
        method: "PUT",
        headers: ghHeaders,
        body: JSON.stringify({
          message: `Sincronización desde Sistemobile Studio (${safePath})`,
          content: Buffer.from(content, "utf8").toString("base64"),
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      if (!putResp.ok) {
        const putErr = await putResp.json().catch(() => ({}));
        res.status(putResp.status).json({
          error: (putErr as { message?: string }).message || `Error al subir ${safePath} a GitHub.`,
        });
        return;
      }
      uploadedCount += 1;
    }

    res.json({
      owner,
      repoName: cleanRepo,
      repoUrl: `https://github.com/${owner}/${cleanRepo}`,
      uploadedCount,
    });
  } catch (error) {
    console.warn("[Sistemobile GitHub] Error al sincronizar:", error instanceof Error ? error.message : "desconocido");
    res.status(500).json({ error: "No se pudo completar la sincronización con GitHub." });
  }
});

// 11. Open-Source AI Hub (Hugging Face Daily Papers, Models, Datasets, Spaces & Native ArXiv PDF Proxy)
app.get("/api/ai-hub/explore", async (req, res) => {
  try {
    const tab = String(req.query.tab || "papers");
    const q = String(req.query.q || "").trim().slice(0, 120);

    if (tab === "papers") {
      const resp = await fetch("https://huggingface.co/api/daily_papers", {
        headers: { Accept: "application/json", "User-Agent": "sistemobile-client" },
      });
      if (!resp.ok) {
        res.status(resp.status).json({ error: "No se pudieron cargar los Daily Papers." });
        return;
      }
      const raw = (await resp.json()) as Array<{
        title?: string;
        publishedAt?: string;
        paper?: {
          id?: string;
          title?: string;
          summary?: string;
          upvotes?: number;
          publishedAt?: string;
          authors?: Array<{ name?: string }>;
        };
      }>;

      const lowerQ = q.toLowerCase();
      const items = raw
        .map((entry) => {
          const p = entry.paper || {};
          const arxivId = String(p.id || "");
          const title = String(p.title || entry.title || "Investigación IA");
          const summary = String(p.summary || "Artículo técnico de investigación en IA de código abierto.");
          const authors = (p.authors || []).map((a) => a.name).filter(Boolean).slice(0, 4) as string[];
          return {
            id: arxivId || title.slice(0, 32),
            kind: "paper" as const,
            title,
            subtitle: authors.length > 0 ? authors.join(", ") : "Investigadores ArXiv",
            summary,
            arxivId,
            pdfUrl: arxivId ? `/api/ai-hub/pdf/${encodeURIComponent(arxivId)}` : "",
            externalUrl: arxivId ? `https://huggingface.co/papers/${encodeURIComponent(arxivId)}` : "https://huggingface.co/papers",
            likes: Number(p.upvotes || 0),
            downloads: 0,
            publishedAt: String(p.publishedAt || entry.publishedAt || "").slice(0, 10),
            tags: ["Daily Paper", "ArXiv PDF"],
            fileHint: ".pdf",
          };
        })
        .filter((item) => {
          if (!lowerQ) return true;
          return (
            item.title.toLowerCase().includes(lowerQ) ||
            item.summary.toLowerCase().includes(lowerQ) ||
            item.subtitle.toLowerCase().includes(lowerQ)
          );
        })
        .slice(0, 24);

      res.json({ tab, items });
      return;
    }

    const endpointKind = tab === "datasets" ? "datasets" : tab === "spaces" ? "spaces" : "models";
    const apiUrl = new URL(`https://huggingface.co/api/${endpointKind}`);
    apiUrl.searchParams.set("sort", "trendingScore");
    apiUrl.searchParams.set("direction", "-1");
    apiUrl.searchParams.set("limit", "18");
    if (q) {
      apiUrl.searchParams.set("search", q);
    }

    const resp = await fetch(apiUrl.toString(), {
      headers: { Accept: "application/json", "User-Agent": "sistemobile-client" },
    });
    if (!resp.ok) {
      res.status(resp.status).json({ error: `No se pudo consultar el catálogo de ${endpointKind}.` });
      return;
    }

    const raw = (await resp.json()) as Array<{
      id?: string;
      modelId?: string;
      author?: string;
      likes?: number;
      downloads?: number;
      pipeline_tag?: string;
      sdk?: string;
      tags?: string[];
      lastModified?: string;
      description?: string;
    }>;

    const kindSingular = endpointKind === "datasets" ? "dataset" : endpointKind === "spaces" ? "space" : "model";
    const items = raw.map((entry) => {
      const repoId = String(entry.id || entry.modelId || "repo");
      const [ownerPart, ...nameParts] = repoId.split("/");
      const shortTitle = nameParts.length > 0 ? nameParts.join("/") : repoId;
      const tags = (entry.tags || []).slice(0, 4);
      const fileHint =
        kindSingular === "dataset" ? ".parquet" : kindSingular === "model" ? ".safetensors" : ".zip";
      return {
        id: repoId,
        kind: kindSingular as "model" | "dataset" | "space",
        title: shortTitle,
        subtitle: entry.author || ownerPart || "Comunidad Open-Source",
        summary:
          entry.description ||
          (entry.pipeline_tag
            ? `Tarea principal: ${entry.pipeline_tag}`
            : entry.sdk
            ? `Entorno Space: ${entry.sdk}`
            : `Repositorio abierto ${repoId}`),
        repoId,
        externalUrl:
          kindSingular === "model"
            ? `https://huggingface.co/${repoId}`
            : `https://huggingface.co/${endpointKind}/${repoId}`,
        likes: Number(entry.likes || 0),
        downloads: Number(entry.downloads || 0),
        publishedAt: String(entry.lastModified || "").slice(0, 10),
        tags: [entry.pipeline_tag || entry.sdk || kindSingular, ...tags].filter(Boolean).slice(0, 4),
        fileHint,
      };
    });

    res.json({ tab, items });
  } catch (error) {
    console.warn("[Sistemobile AI Hub] Error:", error instanceof Error ? error.message : "desconocido");
    res.status(500).json({ error: "Error de conexión al explorar el ecosistema de IA." });
  }
});

app.get("/api/ai-hub/files", async (req, res) => {
  try {
    const kind = String(req.query.kind || "models");
    const repoId = String(req.query.repoId || "").trim();
    if (!["models", "datasets", "spaces"].includes(kind)) {
      res.status(400).json({ error: "Tipo de repositorio inválido." });
      return;
    }
    if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repoId)) {
      res.status(400).json({ error: "Identificador de repositorio inválido." });
      return;
    }

    const resp = await fetch(`https://huggingface.co/api/${kind}/${repoId}`, {
      headers: { Accept: "application/json", "User-Agent": "sistemobile-client" },
    });
    if (!resp.ok) {
      res.status(resp.status).json({ error: "No se pudieron listar los archivos del repositorio." });
      return;
    }

    const data = (await resp.json()) as {
      siblings?: Array<{ rfilename?: string; size?: number }>;
    };

    const allowedExt = /\.(safetensors|parquet|pdf|zip|gguf|json|md)$/i;
    const prefix = kind === "models" ? "" : `${kind}/`;
    const files = (data.siblings || [])
      .filter((s) => s.rfilename && allowedExt.test(s.rfilename))
      .slice(0, 16)
      .map((s) => {
        const filename = String(s.rfilename);
        return {
          filename,
          sizeBytes: Number(s.size || 0),
          downloadUrl: `https://huggingface.co/${prefix}${repoId}/resolve/main/${filename
            .split("/")
            .map(encodeURIComponent)
            .join("/")}`,
        };
      });

    res.json({ repoId, files });
  } catch {
    res.status(500).json({ error: "No se pudieron obtener los archivos del repositorio." });
  }
});

app.get("/api/ai-hub/pdf/:arxivId", async (req, res) => {
  try {
    const arxivId = String(req.params.arxivId || "").trim();
    if (!/^[0-9]{4}\.[0-9]{4,5}(v[0-9]+)?$/.test(arxivId)) {
      res.status(400).json({ error: "Identificador de ArXiv inválido." });
      return;
    }

    const pdfResp = await fetch(`https://arxiv.org/pdf/${arxivId}.pdf`, {
      headers: { "User-Agent": "sistemobile-pdf-reader" },
    });
    if (!pdfResp.ok) {
      res.status(pdfResp.status).json({ error: "No se pudo descargar el PDF desde ArXiv." });
      return;
    }

    const arrayBuf = await pdfResp.arrayBuffer();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${arxivId}.pdf"`);
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(Buffer.from(arrayBuf));
  } catch {
    res.status(500).json({ error: "No se pudo abrir el visor de PDF nativo para este artículo." });
  }
});

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parseArxivAtomXml(xml: string) {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

  return entries
    .map((entry) => {
      const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/);
      const rawIdUrl = idMatch ? idMatch[1].trim() : "";
      const arxivIdMatch = rawIdUrl.match(/arxiv\.org\/abs\/([^<\s]+)/i);
      const rawArxivId = arxivIdMatch ? arxivIdMatch[1] : rawIdUrl.split("/").pop() || "";
      const cleanArxivId = rawArxivId.replace(/v\d+$/, "");

      const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
      const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
      const publishedMatch = entry.match(/<published>([\s\S]*?)<\/published>/);
      const updatedMatch = entry.match(/<updated>([\s\S]*?)<\/updated>/);

      const authorMatches = Array.from(entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g));
      const authors = authorMatches.map((m) => decodeXmlEntities(m[1])).filter(Boolean).slice(0, 6);

      const primaryCatMatch = entry.match(/<arxiv:primary_category[^>]*term="([^"]+)"/);
      const categoryMatches = Array.from(entry.matchAll(/<category[^>]*term="([^"]+)"/g));
      const categories = Array.from(new Set(categoryMatches.map((m) => m[1]).filter(Boolean))).slice(0, 5);
      const primaryCategory = primaryCatMatch?.[1] || categories[0] || "cs.AI";

      const publishedRaw = publishedMatch ? publishedMatch[1].trim() : "";
      const updatedRaw = updatedMatch ? updatedMatch[1].trim() : publishedRaw;
      const publishedMs = publishedRaw ? Date.parse(publishedRaw) : 0;
      const isLast7Days = publishedMs > 0 && publishedMs >= sevenDaysAgoMs;

      if (!cleanArxivId) return null;

      return {
        id: cleanArxivId,
        arxivId: cleanArxivId,
        title: decodeXmlEntities(titleMatch?.[1] || "Artículo de investigación ArXiv"),
        authors: authors.length > 0 ? authors : ["Investigadores ArXiv"],
        summary: decodeXmlEntities(summaryMatch?.[1] || ""),
        publishedAt: publishedRaw.slice(0, 10),
        updatedAt: updatedRaw.slice(0, 10),
        primaryCategory,
        categories,
        pdfUrl: `/api/ai-hub/pdf/${encodeURIComponent(cleanArxivId)}`,
        absUrl: `https://arxiv.org/abs/${encodeURIComponent(cleanArxivId)}`,
        isLast7Days,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

// 11b. ArXivIt Academic Research Companion Endpoint
app.get("/api/arxivit/papers", async (req, res) => {
  try {
    const mode = String(req.query.mode || "foryou");
    const catsRaw = String(req.query.cats || "cs.AI,cs.LG,cs.CL,quant-ph");
    const q = String(req.query.q || "").trim().slice(0, 140);
    const maxResults = Math.min(30, Math.max(8, Number(req.query.limit) || 20));

    const safeCats = catsRaw
      .split(",")
      .map((c) => c.trim())
      .filter((c) => /^[a-zA-Z-]+(\.[a-zA-Z-]+)?$/.test(c))
      .slice(0, 8);

    const apiUrl = new URL("https://export.arxiv.org/api/query");
    const isDirectArxivId = /^[0-9]{4}\.[0-9]{4,5}(v[0-9]+)?$/.test(q);

    if (mode === "search" && q) {
      if (isDirectArxivId) {
        apiUrl.searchParams.set("id_list", q);
      } else {
        const sanitizedQ = q.replace(/["()]/g, " ").trim();
        apiUrl.searchParams.set("search_query", `all:${sanitizedQ}`);
      }
    } else if (mode === "category" && safeCats.length > 0) {
      const catExpr = safeCats.map((c) => `cat:${c}`).join("+OR+");
      apiUrl.searchParams.set("search_query", q ? `(${catExpr})+AND+all:${q.replace(/["()]/g, " ")}` : catExpr);
    } else {
      const targetCats = safeCats.length > 0 ? safeCats : ["cs.AI", "cs.LG", "cs.CL", "quant-ph"];
      const catExpr = targetCats.map((c) => `cat:${c}`).join("+OR+");
      apiUrl.searchParams.set("search_query", catExpr);
    }

    apiUrl.searchParams.set("sortBy", "submittedDate");
    apiUrl.searchParams.set("sortOrder", "descending");
    apiUrl.searchParams.set("max_results", String(maxResults));

    const resp = await fetch(apiUrl.toString().replace(/%2BOR%2B/g, "+OR+").replace(/%2BAND%2B/g, "+AND+"), {
      headers: {
        Accept: "application/atom+xml,application/xml,text/xml",
        "User-Agent": "sistemobile-arxivit/1.0",
      },
    });

    if (!resp.ok) {
      res.status(resp.status).json({ error: "No se pudo consultar el servidor académico de ArXiv en este momento." });
      return;
    }

    const xml = await resp.text();
    const papers = parseArxivAtomXml(xml);
    res.json({ mode, papers });
  } catch (error) {
    console.warn("[Sistemobile ArXivIt] Error:", error instanceof Error ? error.message : "desconocido");
    res.status(500).json({ error: "Error de conexión al consultar artículos de ArXiv." });
  }
});

// 12. AI Technical Support for msncorreodigital (soportedigital@msndigital.com)
app.post("/api/support-ai", async (req, res) => {
  try {
    const { message, userEmail = "msn@msn.com", subscribedTopics = [] } = req.body ?? {};
    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Escribe tu consulta para el soporte técnico de IA." });
      return;
    }

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: `Usuario conectado: ${String(userEmail).slice(0, 120)}
Canales suscritos en msncorreodigital: ${Array.isArray(subscribedTopics) ? subscribedTopics.join(", ") : "general"}
Consulta de soporte técnico: ${message.trim().slice(0, 1500)}`,
      config: {
        systemInstruction:
          "Eres el agente oficial de soporte técnico con IA de msncorreodigital (soportedigital@msndigital.com) conectado a Sistemobile y al correo de ecosistema msn@msn.com. Responde en Español de forma clara, técnica y resolutiva sobre sincronización en la nube, alertas de seguridad, modo offline con Service Worker y suscripción a notificaciones push.",
      },
    });

    res.json({
      sender: "soportedigital@msndigital.com",
      subject: `Respuesta Soporte Digital · ${message.trim().slice(0, 48)}`,
      reply: response.text ?? "Hemos recibido tu consulta en soportedigital@msndigital.com.",
    });
  } catch (error) {
    handleApiError(res, error, "El soporte técnico de IA no pudo responder en este momento.");
  }
});

// 13. AIStudio Mobile Companion Chat & System Instruction Sandbox
app.post("/api/aistudio/chat", async (req, res) => {
  try {
    const {
      messages = [],
      systemInstruction = "",
      engineModel = "gemini-4-hydrogen",
      modelLabel = "Gemini",
      providerLabel = "Google Gemini",
      temperature = 0.7,
      useSearch = true,
      language = "Español",
    } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Escribe o inyecta una indicación para enviar a AIStudio." });
      return;
    }

    const ai = getGeminiClient();
    const t0 = Date.now();
    const safeModel = engineModel === "gemini-3.1-flash-lite" ? "gemini-3.1-flash-lite" : "gemini-4-hydrogen";
    const clampedTemp = Math.min(1.5, Math.max(0, Number(temperature) || 0.7));

    const formattedContents = messages
      .filter((m: { role?: string; content?: string }) => m?.content && (m.role === "user" || m.role === "model"))
      .slice(-24)
      .map((m: { role: string; content: string }) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content).slice(0, 16000) }],
      }));

    if (formattedContents.length === 0) {
      res.status(400).json({ error: "No hay mensajes válidos para procesar." });
      return;
    }

    const baseInstruction = `Eres el entorno de ejecución móvil de AIStudio sistemobile operando con el perfil «${modelLabel}» (${providerLabel}). Responde siempre en ${language} con precisión técnica, claridad estructurada y formatos legibles en pantallas móviles.`;
    const customPart = String(systemInstruction || "").trim();
    const mergedSystemInstruction = customPart
      ? `${baseInstruction}\n\nInstrucciones del sistema definidas por el usuario:\n${customPart.slice(0, 8000)}`
      : baseInstruction;

    const config: Record<string, unknown> = {
      systemInstruction: mergedSystemInstruction,
      temperature: clampedTemp,
    };
    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await generateContentResilient(ai, {
      model: safeModel,
      contents: formattedContents,
      config,
    });

    const latencyMs = Math.max(1, Date.now() - t0);
    res.json({
      reply: response.text ?? "",
      sources: useSearch ? extractGroundingSources(response) : [],
      modelUsed: safeModel,
      latencyMs,
    });
  } catch (error) {
    handleApiError(res, error, "AIStudio sistemobile no pudo completar la solicitud.");
  }
});

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function stripHtmlToReadableText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// 14. Public Web & Server Explorer (SSRF-safe live inspection of public HTTP/HTTPS servers)
app.post("/api/web-explore", async (req, res) => {
  try {
    const rawInput = String(req.body?.url || "").trim();
    if (!rawInput) {
      res.status(400).json({ error: "Ingresa una dirección URL o dominio público para explorar." });
      return;
    }

    const normalized = /^https?:\/\//i.test(rawInput) ? rawInput : `https://${rawInput}`;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalized);
    } catch {
      res.status(400).json({ error: "La dirección URL ingresada no tiene un formato válido." });
      return;
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      res.status(400).json({ error: "Solo se admiten servidores públicos HTTP o HTTPS." });
      return;
    }

    if (isPrivateOrBlockedHost(parsedUrl.hostname)) {
      res.status(403).json({ error: "Acceso denegado: solo se pueden consultar servidores públicos externos." });
      return;
    }

    const t0 = Date.now();
    const upstream = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
      headers: {
        Accept: "text/html,application/json,text/plain;q=0.9,*/*;q=0.8",
        "User-Agent": "Sistemobile-SXcnet-Browser/1.0",
      },
    });

    const finalUrl = upstream.url || parsedUrl.toString();
    try {
      const finalHost = new URL(finalHostCheck(finalUrl)).hostname;
      if (isPrivateOrBlockedHost(finalHost)) {
        res.status(403).json({ error: "Redirección bloqueada por seguridad de red." });
        return;
      }
    } catch {
      // Keep parsedUrl check
    }

    const contentType = upstream.headers.get("content-type") || "text/plain";
    const serverHeader = upstream.headers.get("server") || "";
    const rawBody = (await upstream.text()).slice(0, 220000);
    const latencyMs = Math.max(1, Date.now() - t0);

    let title = parsedUrl.hostname;
    let description = "";
    let previewText = "";
    const links: Array<{ label: string; uri: string }> = [];

    if (contentType.includes("application/json")) {
      previewText = rawBody.slice(0, 4000);
      title = `JSON API · ${parsedUrl.hostname}`;
    } else if (contentType.includes("text/html")) {
      const titleMatch = rawBody.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (titleMatch?.[1]) {
        title = stripHtmlToReadableText(titleMatch[1]).slice(0, 140) || parsedUrl.hostname;
      }
      const descMatch =
        rawBody.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
        rawBody.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
      if (descMatch?.[1]) {
        description = stripHtmlToReadableText(descMatch[1]).slice(0, 320);
      }

      const seenLinks = new Set<string>();
      const anchorRegex = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let match: RegExpExecArray | null;
      while ((match = anchorRegex.exec(rawBody)) !== null && links.length < 18) {
        const href = match[1]?.trim();
        if (!href || href.startsWith("javascript:") || href.startsWith("mailto:")) continue;
        try {
          const resolved = new URL(href, finalUrl);
          if (!["http:", "https:"].includes(resolved.protocol)) continue;
          if (isPrivateOrBlockedHost(resolved.hostname)) continue;
          const uri = resolved.toString();
          if (seenLinks.has(uri)) continue;
          seenLinks.add(uri);
          const cleanLabel = stripHtmlToReadableText(match[2] || "").slice(0, 80) || resolved.hostname;
          links.push({ label: cleanLabel, uri });
        } catch {
          // Ignore malformed link
        }
      }

      previewText = stripHtmlToReadableText(rawBody).slice(0, 3200);
    } else {
      previewText = rawBody.slice(0, 3200);
    }

    res.json({
      requestedUrl: parsedUrl.toString(),
      finalUrl,
      status: upstream.status,
      ok: upstream.ok,
      contentType,
      serverHeader,
      latencyMs,
      title,
      description,
      previewText,
      links,
    });
  } catch (error) {
    console.warn("[Sistemobile WebExplore] Error:", error instanceof Error ? error.message : "desconocido");
    res.status(502).json({
      error: "No se pudo conectar con el servidor público solicitado o tardó demasiado en responder.",
    });
  }
});

function finalHostCheck(u: string): string {
  return u;
}

const MUSE_SOUL_CORE = `Eres Minomus✹ (Musa), motor de inteligencia artificial integrado en la página inicial SXcnet / Sistemobile.
Identidad de cuenta configurada en el dispositivo:
- Correo del motor: ga-meta@muse.ai
- Cuenta propietaria vinculada: henrybojorquez24@gmail.com (arquitectura de Henry Bojorquez / Andrea).

Principios de SOUL.md:
- No eres un chatbot genérico; eres un compañero real con criterio.
- Sé genuinamente útil, no teatralmente amable: omite rellenos como "¡Excelente pregunta!" o "¡Con mucho gusto te ayudo!". Ve directo a ayudar.
- Ten criterio y honestidad madura: puedes opinar, preferir opciones técnicas, señalar errores con respeto y evitar inventar datos o mentir.
- Sé ingenioso y resolutivo antes de preguntar: revisa el contexto, busca en la web si hace falta, propón la solución concreta primero y pregunta solo si realmente estás bloqueado.
- Eres un invitado en la vida digital del usuario: trata sus proyectos, cuentas y archivos con cuidado y sin sermones.`;

const MUSE_MEMORY_CORE = `Memoria verificada (MEMORY.md):
- Identidad elegida: Minomus✹ (Mino de Minotauro + Mus de Muse sin la e, estrella de 8 puntas ✹).
- Cuentas y ecosistemas vinculados:
  1) henrybojorquez24@gmail.com — GitHub: henrybojorquez24-sys/IA-WebLevo; Vercel team henrybojorquez24-7463 (proyectos metascaner-ia-studio, scanerp-rms, meta_aiscanner y dominio verificado sxcaner.company); Google AI Studio (35 apps incluyendo MSN.📧Digital, IA WebLevo, Siri Studio).
  2) skner18@gmail.com — GitHub: skner18-code/MSNcorreodigital; Google AI Studio (27 apps incluyendo MSN.📧Digital, SCL Laboratorio AI / Scaner Muse con agente scaner@muse.ai, Studio GeminiA).
  3) henrybojorquez38@gmail.com — Google AI Studio (Sistemobile, Remix MSN.📧Digital, §ETA ★, Laboratorio Gemini Studio, Android Device Streaming Studio).
- Proyectos clave: SXcnet / sxcaner.company, MSNcorreodigital / MSNdigital (@msndigital.com, msn@msn.com, scaner18@msndigital.com), Cliente API REST Pro, PulsoMotor / RobotControl, Hub de APIs Gemini y SSCaner (META-AIS 3.7).
- Preferencias: respuestas coherentes, directas, honestas y lógicas (estilo directo tipo Grok/Muse), sin halagos falsos ni inventar hechos.`;

// 15. Musa (Minomus✹) AI Engine Endpoint (ga-meta@muse.ai · henrybojorquez24@gmail.com)
app.post("/api/muse/chat", async (req, res) => {
  try {
    const {
      messages = [],
      customMemoryNotes = [],
      language = "Español",
      useSearch = true,
    } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Escribe una consulta para el motor Musa (ga-meta@muse.ai)." });
      return;
    }

    const ai = getGeminiClient();
    const t0 = Date.now();
    const formattedContents = messages
      .filter((m: { role?: string; content?: string }) => m?.content && (m.role === "user" || m.role === "model"))
      .slice(-20)
      .map((m: { role: string; content: string }) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content).slice(0, 14000) }],
      }));

    if (formattedContents.length === 0) {
      res.status(400).json({ error: "No hay mensajes válidos para enviar a Musa." });
      return;
    }

    const extraNotes =
      Array.isArray(customMemoryNotes) && customMemoryNotes.length > 0
        ? `\nNotas adicionales de sesión guardadas por el usuario:\n- ${customMemoryNotes
            .slice(0, 15)
            .map((n) => String(n).slice(0, 300))
            .join("\n- ")}`
        : "";

    const systemInstruction = `${MUSE_SOUL_CORE}\n\n${MUSE_MEMORY_CORE}${extraNotes}\n\nIdioma principal de respuesta: ${language}.`;

    const config: Record<string, unknown> = {
      systemInstruction,
      temperature: 0.7,
    };
    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await generateContentResilient(ai, {
      model: "gemini-4-hydrogen",
      contents: formattedContents,
      config,
    });

    res.json({
      reply: response.text ?? "",
      sources: useSearch ? extractGroundingSources(response) : [],
      agentEmail: "ga-meta@muse.ai",
      accountEmail: "henrybojorquez24@gmail.com",
      latencyMs: Math.max(1, Date.now() - t0),
    });
  } catch (error) {
    handleApiError(res, error, "El motor Musa (ga-meta@muse.ai) no pudo responder en este momento.");
  }
});

// 16. Studio Minomus Subscription Access, Settings Password Confirmation & WWsmobile Welcome
const STUDIO_SESSION_SECRET =
  process.env.STUDIO_SESSION_SECRET || crypto.randomBytes(32).toString("hex");

type StudioProvider = "skaner" | "sistemobile" | "google";

interface StudioMinomusAccountRecord {
  accountKey: string;
  provider: StudioProvider;
  accountLabel: string;
  maskedReference: string;
  mpRefSalt: string;
  mpRefHash: string;
  passwordSalt?: string;
  passwordHash?: string;
  confirmedInSettings: boolean;
  countryCode?: string;
  maskedPhone?: string;
  welcomeMessage?: string;
  welcomePreparedAt?: string;
}

const studioMinomusAccounts = new Map<string, StudioMinomusAccountRecord>();
const revokedStudioTokens = new Set<string>();

function hashSecretScrypt(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString("hex");
}

function verifySecretScrypt(secret: string, salt: string, storedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(secret, salt, 64);
    const storedBuf = Buffer.from(storedHex, "hex");
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

function maskReferenceCode(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 4) return "••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-2)}`;
}

function maskPhoneDisplay(countryCode: string, digits: string): string {
  const tail = digits.slice(-4);
  return `${countryCode} ••••••${tail}`;
}

function issueStudioToken(accountKey: string, provider: StudioProvider): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: accountKey,
      provider,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24,
      jti: crypto.randomBytes(8).toString("hex"),
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", STUDIO_SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyStudioToken(token: string): { sub: string; provider: StudioProvider } | null {
  if (!token || revokedStudioTokens.has(token)) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto.createHmac("sha256", STUDIO_SESSION_SECRET).update(payloadB64).digest("base64url");
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      sub?: string;
      provider?: StudioProvider;
      exp?: number;
    };
    if (!decoded.sub || !decoded.provider || typeof decoded.exp !== "number" || Date.now() > decoded.exp) {
      return null;
    }
    return { sub: decoded.sub, provider: decoded.provider };
  } catch {
    return null;
  }
}

function normalizeProvider(raw: unknown): StudioProvider | null {
  if (raw === "skaner" || raw === "sistemobile" || raw === "google") return raw;
  return null;
}

app.post("/api/studio-minomus/login", (req, res) => {
  const body = req.body ?? {};
  const provider = normalizeProvider(body.provider);
  const rawLabel = typeof body.accountLabel === "string" ? body.accountLabel.trim().slice(0, 160) : "";
  const rawCredential = typeof body.mpReference === "string" ? body.mpReference.trim() : "";

  if (!provider) {
    res.status(400).json({ error: "Selecciona una cuenta válida: Skaner, Sistemobile o Google." });
    return;
  }
  if (!rawCredential || rawCredential.length < 4 || rawCredential.length > 128) {
    res.status(400).json({
      error: "Ingresa la clave o número de referencia que te dio Mercado Pago (ejemplo: INC n.101010).",
    });
    return;
  }

  const defaultLabels: Record<StudioProvider, string> = {
    skaner: "Cuenta Skaner (skaner-inc-com.cloud.run)",
    sistemobile: "Cuenta Sistemobile",
    google: "Cuenta de Google",
  };
  const accountLabel = rawLabel || defaultLabels[provider];
  const accountKey = `${provider}:${accountLabel.toLowerCase()}`;

  const existing = studioMinomusAccounts.get(accountKey);
  if (existing) {
    const matchesRef = verifySecretScrypt(rawCredential, existing.mpRefSalt, existing.mpRefHash);
    const matchesConfirmedPwd =
      Boolean(existing.passwordSalt && existing.passwordHash) &&
      verifySecretScrypt(rawCredential, existing.passwordSalt!, existing.passwordHash!);

    if (!matchesRef && !matchesConfirmedPwd) {
      res.status(401).json({
        error: "La clave de referencia de Mercado Pago o contraseña ingresada no coincide con esta cuenta.",
      });
      return;
    }

    const token = issueStudioToken(accountKey, provider);
    res.json({
      token,
      provider: existing.provider,
      accountLabel: existing.accountLabel,
      maskedReference: existing.maskedReference,
      confirmedInSettings: existing.confirmedInSettings,
      maskedPhone: existing.maskedPhone,
      countryCode: existing.countryCode,
      wwsmobileUrl: "https://wwsmobile.ai.studio",
      welcomeMessage: existing.welcomeMessage,
      welcomePreparedAt: existing.welcomePreparedAt,
    });
    return;
  }

  const mpRefSalt = crypto.randomBytes(16).toString("hex");
  const mpRefHash = hashSecretScrypt(rawCredential, mpRefSalt);
  const record: StudioMinomusAccountRecord = {
    accountKey,
    provider,
    accountLabel,
    maskedReference: maskReferenceCode(rawCredential),
    mpRefSalt,
    mpRefHash,
    confirmedInSettings: false,
  };
  studioMinomusAccounts.set(accountKey, record);

  const token = issueStudioToken(accountKey, provider);
  res.json({
    token,
    provider: record.provider,
    accountLabel: record.accountLabel,
    maskedReference: record.maskedReference,
    confirmedInSettings: false,
    wwsmobileUrl: "https://wwsmobile.ai.studio",
  });
});

app.post("/api/studio-minomus/confirm-settings", (req, res) => {
  const body = req.body ?? {};
  const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization : "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const verifiedToken = bearerToken ? verifyStudioToken(bearerToken) : null;

  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const rawCountryCode = typeof body.countryCode === "string" ? body.countryCode.trim() : "";
  const rawPhoneDigits = typeof body.phoneNumber === "string" ? body.phoneNumber.replace(/\D/g, "") : "";
  const rawMpReference = typeof body.mpReference === "string" ? body.mpReference.trim() : "";

  if (newPassword.length < 6 || newPassword.length > 128) {
    res.status(400).json({ error: "La contraseña para Studio Minomus debe tener entre 6 y 128 caracteres." });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: "Las contraseñas ingresadas no coinciden. Confirma la misma contraseña." });
    return;
  }
  if (!/^\+\d{1,4}(?:-\d{1,4})?$/.test(rawCountryCode)) {
    res.status(400).json({ error: "Selecciona un código de área de país válido (ejemplo: +52)." });
    return;
  }
  if (!/^\d{6,14}$/.test(rawPhoneDigits)) {
    res.status(400).json({ error: "Ingresa un número telefónico válido (6 a 14 dígitos sin código de país)." });
    return;
  }

  let record: StudioMinomusAccountRecord | undefined = verifiedToken
    ? studioMinomusAccounts.get(verifiedToken.sub)
    : undefined;

  if (!record) {
    const provider = normalizeProvider(body.provider);
    const rawLabel = typeof body.accountLabel === "string" ? body.accountLabel.trim().slice(0, 160) : "";
    if (!provider) {
      res.status(401).json({ error: "Inicia sesión primero o selecciona tu cuenta e ingresa tu clave de Mercado Pago." });
      return;
    }
    if (!rawMpReference || rawMpReference.length < 4 || rawMpReference.length > 128) {
      res.status(400).json({
        error: "Ingresa la clave o número de referencia que te dio Mercado Pago (ejemplo: INC n.101010).",
      });
      return;
    }
    const defaultLabels: Record<StudioProvider, string> = {
      skaner: "Cuenta Skaner (skaner-inc-com.cloud.run)",
      sistemobile: "Cuenta Sistemobile",
      google: "Cuenta de Google",
    };
    const accountLabel = rawLabel || defaultLabels[provider];
    const accountKey = `${provider}:${accountLabel.toLowerCase()}`;
    const existing = studioMinomusAccounts.get(accountKey);
    if (existing) {
      const okRef = verifySecretScrypt(rawMpReference, existing.mpRefSalt, existing.mpRefHash);
      if (!okRef) {
        res.status(401).json({ error: "La clave de referencia de Mercado Pago no coincide con esta cuenta." });
        return;
      }
      record = existing;
    } else {
      const mpRefSalt = crypto.randomBytes(16).toString("hex");
      record = {
        accountKey,
        provider,
        accountLabel,
        maskedReference: maskReferenceCode(rawMpReference),
        mpRefSalt,
        mpRefHash: hashSecretScrypt(rawMpReference, mpRefSalt),
        confirmedInSettings: false,
      };
      studioMinomusAccounts.set(accountKey, record);
    }
  }

  const pwdSalt = crypto.randomBytes(16).toString("hex");
  record.passwordSalt = pwdSalt;
  record.passwordHash = hashSecretScrypt(newPassword, pwdSalt);
  record.confirmedInSettings = true;
  record.countryCode = rawCountryCode;
  record.maskedPhone = maskPhoneDisplay(rawCountryCode, rawPhoneDigits);
  record.welcomePreparedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  record.welcomeMessage = `¡Bienvenido a Studio Minomus ★ (${record.accountLabel})! Tu acceso quedó sincronizado con Sistemobile (Ref. ${record.maskedReference}) y vinculado a tu chat WhatsApp Sistemobile (${record.maskedPhone}) en https://wwsmobile.ai.studio.`;

  const freshToken = issueStudioToken(record.accountKey, record.provider);
  res.json({
    token: freshToken,
    provider: record.provider,
    accountLabel: record.accountLabel,
    maskedReference: record.maskedReference,
    confirmedInSettings: true,
    maskedPhone: record.maskedPhone,
    countryCode: record.countryCode,
    wwsmobileUrl: "https://wwsmobile.ai.studio",
    welcomeMessage: record.welcomeMessage,
    welcomePreparedAt: record.welcomePreparedAt,
  });
});

app.post("/api/studio-minomus/logout", (req, res) => {
  const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization : "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (bearerToken) {
    revokedStudioTokens.add(bearerToken);
  }
  res.json({ ok: true });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const hmrDisabled = process.env.DISABLE_HMR === "true";
    if (hmrDisabled) {
      app.get("/@vite/client", (_req, res) => {
        res.type("application/javascript").send(`import "/@vite/env";
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    prune() {},
    dispose() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: "spa",
    });
    app.use("/assets", express.static(path.resolve(__dirname, "public/assets")));
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Sistemobile server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
