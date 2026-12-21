import { NavSection } from "../types";

export type StyleThemeId =
  | "dorado-fuego"
  | "azul-oceano"
  | "verde-esmeralda"
  | "morado-neon"
  | "rosa-coral"
  | "blanco-perla"
  | "negro-carbon"
  | "rojo-rubi";

export type UiLang = "es" | "en";

export type HomeSectionId =
  | "nodes"
  | "browsers"
  | "studios"
  | "bots"
  | "wallet"
  | "tools"
  | "musa"
  | "settings";

export interface StyleThemeConfig {
  id: StyleThemeId;
  nameEs: string;
  nameEn: string;
  isLight: boolean;
  swatchClass: string;
  rootBgClass: string;
  backdropOverlayClass: string;
  backdropImageOpacityClass: string;
  headerClass: string;
  footerClass: string;
  logoTextClass: string;
  cardClass: string;
  cardInteractiveClass: string;
  subCardClass: string;
  borderClass: string;
  textPrimaryClass: string;
  textSecondaryClass: string;
  textAccentClass: string;
  inputWrapperClass: string;
  inputTextClass: string;
  primaryButtonClass: string;
  secondaryButtonClass: string;
  drawerBgClass: string;
  sectionTileAccentClass: string;
}

export const WWBOOK_STYLES: StyleThemeConfig[] = [
  {
    id: "dorado-fuego",
    nameEs: "Dorado Fuego",
    nameEn: "Fiery Gold",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600",
    rootBgClass: "bg-[#080402] text-amber-50",
    backdropOverlayClass: "bg-gradient-to-b from-[#0a0502]/85 via-[#090402]/78 to-[#060301]/95",
    backdropImageOpacityClass: "opacity-45",
    headerClass: "border-amber-500/25 bg-[#0e0602]/85",
    footerClass: "border-amber-500/25 bg-[#0e0602]/90 text-amber-200/80",
    logoTextClass: "text-amber-200 drop-shadow-[0_0_14px_rgba(251,191,36,0.75)]",
    cardClass: "border-amber-500/35 bg-[#120904]/95",
    cardInteractiveClass: "border-amber-500/30 bg-[#140a04]/92 hover:border-amber-400 hover:bg-[#1e0f06]",
    subCardClass: "border-amber-500/25 bg-[#1b0e05]/85",
    borderClass: "border-amber-500/25",
    textPrimaryClass: "text-amber-50",
    textSecondaryClass: "text-amber-200/75",
    textAccentClass: "text-amber-300",
    inputWrapperClass: "border-amber-400/60 bg-[#120904]/95 focus-within:border-amber-300",
    inputTextClass: "text-amber-50 placeholder:text-amber-200/55",
    primaryButtonClass:
      "bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 hover:brightness-110",
    secondaryButtonClass:
      "border-amber-400/40 bg-[#1b0e05] text-amber-100 hover:bg-amber-500/15",
    drawerBgClass: "bg-[#100803] border-amber-500/35",
    sectionTileAccentClass: "text-amber-300 bg-amber-500/15",
  },
  {
    id: "azul-oceano",
    nameEs: "Azul Océano",
    nameEn: "Ocean Blue",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-sky-300 via-sky-500 to-blue-700",
    rootBgClass: "bg-[#030b17] text-sky-50",
    backdropOverlayClass: "bg-gradient-to-b from-[#041022]/88 via-[#030b17]/82 to-[#020812]/95",
    backdropImageOpacityClass: "opacity-30 hue-rotate-[175deg]",
    headerClass: "border-sky-500/25 bg-[#051226]/85",
    footerClass: "border-sky-500/25 bg-[#051226]/90 text-sky-200/80",
    logoTextClass: "text-sky-200 drop-shadow-[0_0_14px_rgba(56,189,248,0.75)]",
    cardClass: "border-sky-500/35 bg-[#07162b]/95",
    cardInteractiveClass: "border-sky-500/30 bg-[#081a33]/92 hover:border-sky-400 hover:bg-[#0c2445]",
    subCardClass: "border-sky-500/25 bg-[#0b2140]/85",
    borderClass: "border-sky-500/25",
    textPrimaryClass: "text-sky-50",
    textSecondaryClass: "text-sky-200/75",
    textAccentClass: "text-sky-300",
    inputWrapperClass: "border-sky-400/60 bg-[#07162b]/95 focus-within:border-sky-300",
    inputTextClass: "text-sky-50 placeholder:text-sky-200/55",
    primaryButtonClass:
      "bg-gradient-to-b from-sky-300 via-sky-400 to-blue-500 text-slate-950 hover:brightness-110",
    secondaryButtonClass:
      "border-sky-400/40 bg-[#0b2140] text-sky-100 hover:bg-sky-500/15",
    drawerBgClass: "bg-[#051226] border-sky-500/35",
    sectionTileAccentClass: "text-sky-300 bg-sky-500/15",
  },
  {
    id: "verde-esmeralda",
    nameEs: "Verde Esmeralda",
    nameEn: "Emerald Green",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-700",
    rootBgClass: "bg-[#02110b] text-emerald-50",
    backdropOverlayClass: "bg-gradient-to-b from-[#03170f]/88 via-[#02110b]/82 to-[#010a06]/95",
    backdropImageOpacityClass: "opacity-30 hue-rotate-[105deg]",
    headerClass: "border-emerald-500/25 bg-[#041a12]/85",
    footerClass: "border-emerald-500/25 bg-[#041a12]/90 text-emerald-200/80",
    logoTextClass: "text-emerald-200 drop-shadow-[0_0_14px_rgba(52,211,153,0.75)]",
    cardClass: "border-emerald-500/35 bg-[#061f15]/95",
    cardInteractiveClass: "border-emerald-500/30 bg-[#072419]/92 hover:border-emerald-400 hover:bg-[#0b3324]",
    subCardClass: "border-emerald-500/25 bg-[#0a2b1e]/85",
    borderClass: "border-emerald-500/25",
    textPrimaryClass: "text-emerald-50",
    textSecondaryClass: "text-emerald-200/75",
    textAccentClass: "text-emerald-300",
    inputWrapperClass: "border-emerald-400/60 bg-[#061f15]/95 focus-within:border-emerald-300",
    inputTextClass: "text-emerald-50 placeholder:text-emerald-200/55",
    primaryButtonClass:
      "bg-gradient-to-b from-emerald-300 via-emerald-400 to-teal-500 text-slate-950 hover:brightness-110",
    secondaryButtonClass:
      "border-emerald-400/40 bg-[#0a2b1e] text-emerald-100 hover:bg-emerald-500/15",
    drawerBgClass: "bg-[#041a12] border-emerald-500/35",
    sectionTileAccentClass: "text-emerald-300 bg-emerald-500/15",
  },
  {
    id: "morado-neon",
    nameEs: "Morado Neón",
    nameEn: "Neon Purple",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-fuchsia-300 via-purple-500 to-violet-700",
    rootBgClass: "bg-[#0b0416] text-purple-50",
    backdropOverlayClass: "bg-gradient-to-b from-[#110622]/88 via-[#0b0416]/82 to-[#07020f]/95",
    backdropImageOpacityClass: "opacity-30 hue-rotate-[245deg]",
    headerClass: "border-purple-500/25 bg-[#120724]/85",
    footerClass: "border-purple-500/25 bg-[#120724]/90 text-purple-200/80",
    logoTextClass: "text-purple-200 drop-shadow-[0_0_14px_rgba(192,132,252,0.8)]",
    cardClass: "border-purple-500/35 bg-[#150929]/95",
    cardInteractiveClass: "border-purple-500/30 bg-[#180b2e]/92 hover:border-purple-400 hover:bg-[#231042]",
    subCardClass: "border-purple-500/25 bg-[#1e0f38]/85",
    borderClass: "border-purple-500/25",
    textPrimaryClass: "text-purple-50",
    textSecondaryClass: "text-purple-200/75",
    textAccentClass: "text-purple-300",
    inputWrapperClass: "border-purple-400/60 bg-[#150929]/95 focus-within:border-purple-300",
    inputTextClass: "text-purple-50 placeholder:text-purple-200/55",
    primaryButtonClass:
      "bg-gradient-to-b from-fuchsia-300 via-purple-400 to-violet-500 text-slate-950 hover:brightness-110",
    secondaryButtonClass:
      "border-purple-400/40 bg-[#1e0f38] text-purple-100 hover:bg-purple-500/15",
    drawerBgClass: "bg-[#120724] border-purple-500/35",
    sectionTileAccentClass: "text-purple-300 bg-purple-500/15",
  },
  {
    id: "rosa-coral",
    nameEs: "Rosa Coral",
    nameEn: "Coral Rose",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-rose-300 via-rose-500 to-pink-700",
    rootBgClass: "bg-[#16060b] text-rose-50",
    backdropOverlayClass: "bg-gradient-to-b from-[#1f0810]/88 via-[#16060b]/82 to-[#0e0306]/95",
    backdropImageOpacityClass: "opacity-30 hue-rotate-[315deg]",
    headerClass: "border-rose-500/25 bg-[#1f0911]/85",
    footerClass: "border-rose-500/25 bg-[#1f0911]/90 text-rose-200/80",
    logoTextClass: "text-rose-200 drop-shadow-[0_0_14px_rgba(251,113,133,0.75)]",
    cardClass: "border-rose-500/35 bg-[#260b14]/95",
    cardInteractiveClass: "border-rose-500/30 bg-[#2b0d17]/92 hover:border-rose-400 hover:bg-[#3a1220]",
    subCardClass: "border-rose-500/25 bg-[#33101c]/85",
    borderClass: "border-rose-500/25",
    textPrimaryClass: "text-rose-50",
    textSecondaryClass: "text-rose-200/75",
    textAccentClass: "text-rose-300",
    inputWrapperClass: "border-rose-400/60 bg-[#260b14]/95 focus-within:border-rose-300",
    inputTextClass: "text-rose-50 placeholder:text-rose-200/55",
    primaryButtonClass:
      "bg-gradient-to-b from-rose-300 via-rose-400 to-pink-500 text-slate-950 hover:brightness-110",
    secondaryButtonClass:
      "border-rose-400/40 bg-[#33101c] text-rose-100 hover:bg-rose-500/15",
    drawerBgClass: "bg-[#1f0911] border-rose-500/35",
    sectionTileAccentClass: "text-rose-300 bg-rose-500/15",
  },
  {
    id: "blanco-perla",
    nameEs: "Blanco Perla",
    nameEn: "Pearl White",
    isLight: true,
    swatchClass: "bg-gradient-to-br from-white via-slate-100 to-slate-300",
    rootBgClass: "bg-[#f4f6f9] text-slate-900",
    backdropOverlayClass: "bg-gradient-to-b from-[#f8fafc]/92 via-[#f4f6f9]/94 to-[#e9eef5]/96",
    backdropImageOpacityClass: "opacity-10",
    headerClass: "border-slate-200 bg-white/92",
    footerClass: "border-slate-200 bg-white/95 text-slate-600",
    logoTextClass: "text-slate-900",
    cardClass: "border-slate-200 bg-white shadow-sm",
    cardInteractiveClass: "border-slate-200 bg-white hover:border-blue-500 hover:bg-slate-50 shadow-sm",
    subCardClass: "border-slate-200 bg-slate-50",
    borderClass: "border-slate-200",
    textPrimaryClass: "text-slate-900",
    textSecondaryClass: "text-slate-600",
    textAccentClass: "text-blue-700",
    inputWrapperClass: "border-slate-300 bg-white focus-within:border-blue-600 shadow-sm",
    inputTextClass: "text-slate-900 placeholder:text-slate-400",
    primaryButtonClass: "bg-slate-900 text-white hover:bg-slate-800",
    secondaryButtonClass: "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200",
    drawerBgClass: "bg-white border-slate-200",
    sectionTileAccentClass: "text-blue-700 bg-blue-50",
  },
  {
    id: "negro-carbon",
    nameEs: "Negro Carbón",
    nameEn: "Carbon Black",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-zinc-400 via-zinc-700 to-zinc-950",
    rootBgClass: "bg-[#09090b] text-zinc-100",
    backdropOverlayClass: "bg-gradient-to-b from-[#0c0c0f]/90 via-[#09090b]/88 to-[#050507]/98",
    backdropImageOpacityClass: "opacity-20 grayscale",
    headerClass: "border-zinc-800 bg-[#0f0f12]/90",
    footerClass: "border-zinc-800 bg-[#0f0f12]/95 text-zinc-400",
    logoTextClass: "text-zinc-100",
    cardClass: "border-zinc-800 bg-[#141417]/95",
    cardInteractiveClass: "border-zinc-800 bg-[#16161a]/95 hover:border-zinc-400 hover:bg-[#1f1f24]",
    subCardClass: "border-zinc-800 bg-[#1c1c21]/90",
    borderClass: "border-zinc-800",
    textPrimaryClass: "text-zinc-100",
    textSecondaryClass: "text-zinc-400",
    textAccentClass: "text-zinc-200",
    inputWrapperClass: "border-zinc-700 bg-[#141417]/95 focus-within:border-zinc-300",
    inputTextClass: "text-zinc-100 placeholder:text-zinc-500",
    primaryButtonClass: "bg-zinc-100 text-zinc-950 hover:bg-white",
    secondaryButtonClass: "border-zinc-700 bg-[#1c1c21] text-zinc-200 hover:bg-zinc-800",
    drawerBgClass: "bg-[#111114] border-zinc-800",
    sectionTileAccentClass: "text-zinc-200 bg-zinc-800",
  },
  {
    id: "rojo-rubi",
    nameEs: "Rojo Rubí",
    nameEn: "Ruby Red",
    isLight: false,
    swatchClass: "bg-gradient-to-br from-red-400 via-red-600 to-rose-900",
    rootBgClass: "bg-[#140406] text-red-50",
    backdropOverlayClass: "bg-gradient-to-b from-[#1e0609]/88 via-[#140406]/82 to-[#0b0203]/95",
    backdropImageOpacityClass: "opacity-30 hue-rotate-[340deg]",
    headerClass: "border-red-500/25 bg-[#1b0508]/85",
    footerClass: "border-red-500/25 bg-[#1b0508]/90 text-red-200/80",
    logoTextClass: "text-red-200 drop-shadow-[0_0_14px_rgba(248,113,113,0.75)]",
    cardClass: "border-red-500/35 bg-[#24080c]/95",
    cardInteractiveClass: "border-red-500/30 bg-[#29090e]/92 hover:border-red-400 hover:bg-[#380d14]",
    subCardClass: "border-red-500/25 bg-[#310b11]/85",
    borderClass: "border-red-500/25",
    textPrimaryClass: "text-red-50",
    textSecondaryClass: "text-red-200/75",
    textAccentClass: "text-red-300",
    inputWrapperClass: "border-red-400/60 bg-[#24080c]/95 focus-within:border-red-300",
    inputTextClass: "text-red-50 placeholder:text-red-200/55",
    primaryButtonClass:
      "bg-gradient-to-b from-red-300 via-red-500 to-rose-600 text-slate-950 hover:brightness-110",
    secondaryButtonClass:
      "border-red-400/40 bg-[#310b11] text-red-100 hover:bg-red-500/15",
    drawerBgClass: "bg-[#1b0508] border-red-500/35",
    sectionTileAccentClass: "text-red-300 bg-red-500/15",
  },
];

export interface EcosystemNodeItem {
  name: string;
  descEs: string;
  descEn: string;
  url?: string;
  statusEs: string;
  statusEn: string;
}

export const ECOSYSTEM_NODES: EcosystemNodeItem[] = [
  {
    name: "Sistemobile",
    descEs: "Plataforma central y navegador AI OS",
    descEn: "Core platform and AI OS browser",
    url: "https://sistemobile.ai.studio/",
    statusEs: "Principal",
    statusEn: "Primary",
  },
  {
    name: "WWsmobile",
    descEs: "Compañero web móvil optimizado",
    descEn: "Optimized mobile web companion",
    url: "https://wwsmobile.ai.studio",
    statusEs: "Publicada",
    statusEn: "Published",
  },
  {
    name: "MSN correo digital",
    descEs: "Centro de notificaciones y correo IA",
    descEn: "AI digital mail and notifications center",
    url: "https://msn-digital.ai.studio",
    statusEs: "Conectada",
    statusEn: "Connected",
  },
  {
    name: "SSCaner-INTel",
    descEs: "Inteligencia analítica y escaneo core",
    descEn: "Analytical intelligence and core scanning",
    url: "https://proud-scan-intel-core.base44.app",
    statusEs: "Base44",
    statusEn: "Base44",
  },
  {
    name: "SXcore AI SDK",
    descEs: "SDK y motor géminis de desarrollo",
    descEn: "Development SDK and Gemini engine",
    url: "https://scanrgeminymetastudio-269350978225.us-east1.run.app/",
    statusEs: "Run Cloud",
    statusEn: "Run Cloud",
  },
  {
    name: "sistemobile DC 🔥 — Nube de Datos",
    descEs: "Infraestructura de datos en la nube y persistencia",
    descEn: "Cloud data infrastructure and persistence",
    url: "https://sistemobile-dc.ai.studio",
    statusEs: "Nube DC",
    statusEn: "DC Cloud",
  },
  {
    name: "SXcaner Company",
    descEs: "Corporativo, patentes e infraestructura general",
    descEn: "Corporate, patents, and general infrastructure",
    url: "https://sxcaner-company.ai.studio",
    statusEs: "Corporativo",
    statusEn: "Corporate",
  },
  {
    name: "Taller-SIM dev",
    descEs: "Taller-SIM dev del ecosistema",
    descEn: "Ecosystem Taller-SIM dev workspace",
    url: "https://taller-sim-dev.ai.studio",
    statusEs: "Conectada",
    statusEn: "Connected",
  },
  {
    name: "HP Siri asistente de Gadrael",
    descEs: "HP Siri asistente de Gadrael del ecosistema",
    url: "https://windowsx-lap-bot.ai.studio",
    descEn: "Ecosystem HP Siri Gadrael assistant",
    statusEs: "Conectada",
    statusEn: "Connected",
  },
  {
    name: "ChromobilSX",
    descEs: "ChromobilSX del ecosistema",
    descEn: "Ecosystem ChromobilSX node",
    url: "https://chromobilsx.ai.studio",
    statusEs: "Conectada",
    statusEn: "Connected",
  },
  {
    name: "WWBookscaner",
    descEs: "Buscador y escáner de libros WWBookscaner del ecosistema.",
    descEn: "Ecosystem WWBookscaner book search and scanner.",
    url: "https://wwbookscaner-search.ai.studio",
    statusEs: "Publicada",
    statusEn: "Published",
  },
  {
    name: "Devil AI",
    descEs: "Estudio Devil AI del ecosistema SXcaner.",
    descEn: "SXcaner ecosystem Devil AI studio.",
    url: "https://devil-ai-sxcaner.ai.studio",
    statusEs: "En línea",
    statusEn: "Online",
  },
  {
    name: "Scaner muse AI",
    descEs: "Estudio Scaner Muse AI del ecosistema.",
    descEn: "Ecosystem Scaner Muse AI studio.",
    url: "https://scaner-muse-ai.ai.studio",
    statusEs: "En línea",
    statusEn: "Online",
  },
  {
    name: "scanerbook GIA",
    descEs: "Libro oficial scanerbook GIA del ecosistema.",
    descEn: "Official ecosystem scanerbook GIA.",
    url: "https://scanerbook-gia.ai.studio",
    statusEs: "En línea",
    statusEn: "Online",
  },
  {
    name: "Leo new AI bot",
    descEs: "Bot Leo new AI del ecosistema.",
    descEn: "Ecosystem Leo new AI bot.",
    url: "https://leo-new-ai-bot.ai.studio",
    statusEs: "En línea",
    statusEn: "Online",
  },
  {
    name: "Opnibotx AI",
    descEs: "Estudio Opnibotx AI del ecosistema.",
    descEn: "Ecosystem Opnibotx AI studio.",
    url: "https://opnibotx-ai.ai.studio",
    statusEs: "En línea",
    statusEn: "Online",
  },
  {
    name: "NovaCell Studio",
    descEs: "Constructor visual de sitios con datos en servidor; Solaris Núcleo 1.618 vive adentro.",
    descEn: "Visual site builder with server-side data; Solaris Núcleo 1.618 lives inside.",
    url: "https://novacell-studio.ai.studio",
    statusEs: "En línea",
    statusEn: "Online",
  },
  {
    name: "Mobile Store",
    descEs: "Tienda de aplicaciones y paquetes móviles del ecosistema",
    descEn: "Ecosystem mobile apps and packages store",
    url: undefined,
    statusEs: "pendiente de publicar",
    statusEn: "pending publication",
  },
];

export interface ExternalDoorItem {
  id: string;
  name: string;
  descEs: string;
  descEn: string;
  url: string;
  tagEs: string;
  tagEn: string;
  secondaryTagEs?: string;
  secondaryTagEn?: string;
}

export const BROWSER_EXTERNAL_DOORS: ExternalDoorItem[] = [
  {
    id: "gameta-browser",
    name: "GAMETA Browser",
    descEs: "Abrir navegador GAMETA en Google AI Studio",
    descEn: "Open GAMETA browser in Google AI Studio",
    url: "https://gameta-browser.ai.studio",
    tagEs: "Externo · Navegador",
    tagEn: "External · Browser",
  },
  {
    id: "skanerai-private-browser",
    name: "SkanerAI Browser Studio · Navegador privado",
    descEs: "Abrir SkanerAI Browser Studio en Google AI Studio en una pestaña nueva",
    descEn: "Open SkanerAI Browser Studio in Google AI Studio in a new tab",
    url: "https://aistudio.google.com/apps/b5d9c80d-9e16-402d-8f60-6fa7a23c99ae?showPreview=true",
    tagEs: "Externo · Privado",
    tagEn: "External · Private",
  },
];

export const STUDIO_DOORS: ExternalDoorItem[] = [
  {
    id: "studio-minomus",
    name: "Studio Minomus ★",
    descEs: "Estudio creativo y espacio neuronal Minomus (acceso solo por suscripción voluntaria)",
    descEn: "Minomus creative studio and neural workspace (voluntary subscription access only)",
    url: "https://mpago.la/1osPhQM",
    tagEs: "Suscripción",
    tagEn: "Subscription",
    secondaryTagEs: "Externo",
    secondaryTagEn: "External",
  },
  {
    id: "githublack-sx",
    name: "GitHublack-sx",
    descEs: "Entorno de código y repositorios GitHublack-sx",
    descEn: "GitHublack-sx code and repositories environment",
    url: "https://githublack-sx-269350978225.us-east1.run.app",
    tagEs: "Externo · Código",
    tagEn: "External · Code",
  },
  {
    id: "gameta-studio",
    name: "GAMETA",
    descEs: "Plataforma principal GAMETA en Google AI Studio",
    descEn: "GAMETA core platform in Google AI Studio",
    url: "https://gameta.ai.studio",
    tagEs: "Externo · Estudio",
    tagEn: "External · Studio",
  },
];

export const BOT_AIRPORT_DOOR: ExternalDoorItem = {
  id: "aeropuerto-bots",
  name: "✈️ Aeropuerto de bots",
  descEs: "Conectar con sistemobile DC 🔥 Nube de Datos y central de bots SXcaner",
  descEn: "Connect with sistemobile DC 🔥 Data Cloud and SXcaner bot hub",
  url: "https://sistemobile-dc.ai.studio",
  tagEs: "Externo · Nube de Datos",
  tagEn: "External · Data Cloud",
};

export interface ToolNavDoor {
  id: string;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  navSection: NavSection;
  kindEs: string;
  kindEn: string;
}

export const PLATFORM_TOOL_DOORS: ToolNavDoor[] = [
  {
    id: "tool-buscar",
    nameEs: "Buscar",
    nameEn: "Search",
    descEs: "Búsqueda web directa (DuckDuckGo/Google) y direcciones URL sin IA",
    descEn: "Direct web search (DuckDuckGo/Google) and URLs without AI",
    navSection: "buscar",
    kindEs: "Interno",
    kindEn: "Internal",
  },
  {
    id: "tool-ia",
    nameEs: "Modo IA",
    nameEn: "AI Mode",
    descEs: "Agente AI OS y asistente conversacional opcional",
    descEn: "Optional AI OS agent and conversational assistant",
    navSection: "ia",
    kindEs: "Interno · IA",
    kindEn: "Internal · AI",
  },
  {
    id: "tool-lens",
    nameEs: "Lens",
    nameEn: "Lens",
    descEs: "Escaneo visual y OCR (cámara apagada hasta que tú la actives)",
    descEn: "Visual scanning and OCR (camera off until you activate it)",
    navSection: "lens",
    kindEs: "Interno · IA",
    kindEn: "Internal · AI",
  },
  {
    id: "tool-traductor",
    nameEs: "Traductor",
    nameEn: "Translator",
    descEs: "Traducción instantánea en más de 130 idiomas",
    descEn: "Instant translation in 130+ languages",
    navSection: "traductor",
    kindEs: "Interno · IA",
    kindEn: "Internal · AI",
  },
  {
    id: "tool-seguridad",
    nameEs: "Seguridad",
    nameEn: "Security",
    descEs: "Estado de privacidad, revisión de enlaces y control de memoria/historial",
    descEn: "Privacy status, link checks, and memory/history controls",
    navSection: "seguridad",
    kindEs: "Interno · Privado",
    kindEn: "Internal · Private",
  },
  {
    id: "tool-aihub",
    nameEs: "Hub IA y ArXivIt",
    nameEn: "AI Hub & ArXivIt",
    descEs: "Artículos científicos, modelos y lector PDF",
    descEn: "Scientific papers, models, and PDF reader",
    navSection: "aihub",
    kindEs: "Interno · IA",
    kindEn: "Internal · AI",
  },
  {
    id: "tool-aistudio",
    nameEs: "AIStudio Móvil",
    nameEn: "AIStudio Mobile",
    descEs: "Consola móvil de prompts",
    descEn: "Mobile prompt console",
    navSection: "aistudio",
    kindEs: "Interno · IA",
    kindEn: "Internal · AI",
  },
  {
    id: "tool-studio-apps",
    nameEs: "Studio Apps",
    nameEn: "Studio Apps",
    descEs: "Editor local y puntos de control de apps",
    descEn: "Local app builder and checkpoints",
    navSection: "studio",
    kindEs: "Interno",
    kindEn: "Internal",
  },
];

export const SECTION_CARDS_META: Array<{
  id: HomeSectionId;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}> = [
  {
    id: "nodes",
    titleEs: "Nodos del ecosistema",
    titleEn: "Ecosystem Nodes",
    descEs: "Aplicaciones SXcaner en línea y estado de publicación",
    descEn: "Online SXcaner applications and publication status",
  },
  {
    id: "browsers",
    titleEs: "Navegadores",
    titleEn: "Browsers",
    descEs: "GAMETA Browser, SkanerAI privado e Incógnito SXwelft",
    descEn: "GAMETA Browser, SkanerAI private & Incógnito SXwelft",
  },
  {
    id: "studios",
    titleEs: "Studios",
    titleEn: "Studios",
    descEs: "Studio Minomus ★, GitHublack-sx y GAMETA",
    descEn: "Studio Minomus ★, GitHublack-sx and GAMETA",
  },
  {
    id: "bots",
    titleEs: "Aeropuerto de bots",
    titleEn: "Bot Airport",
    descEs: "Puerta a la nube de datos y catálogo de bots SXcaner",
    descEn: "Gateway to Data Cloud and SXcaner bot catalog",
  },
  {
    id: "wallet",
    titleEs: "Billetera",
    titleEn: "Wallet",
    descEs: "Billetera scaner DEMO, estadísticas y cuenta",
    descEn: "Billetera scaner DEMO, stats and account",
  },
  {
    id: "tools",
    titleEs: "Herramientas",
    titleEn: "Tools",
    descEs: "Buscar, IA, Lens, Traductor, Servidores y Tendencias",
    descEn: "Search, AI, Lens, Translator, Servers & Trends",
  },
  {
    id: "musa",
    titleEs: "Musa / Minomus",
    titleEn: "Musa / Minomus",
    descEs: "Memoria PDF, Alma PDF, chat y notas rápidas",
    descEn: "Memory PDF, Soul PDF, chat & quick notes",
  },
  {
    id: "settings",
    titleEs: "Ajustes",
    titleEn: "Settings",
    descEs: "8 estilos, idioma ES/EN, tema, región y privacidad",
    descEn: "8 styles, ES/EN language, theme, region & privacy",
  },
];

export const WWBOOK_I18N = {
  es: {
    brandSubtitle: "Sistemobile Blue",
    openPlatform: "Acceder INC",
    backHome: "← Volver al inicio",
    searchPlaceholder: "Buscar puertas (Blue, estudio, privado, IA) o escribir URL / búsqueda web...",
    searchDuckDuckGo: "Buscar en la web (DuckDuckGo)",
    searchGoogle: "Buscar en Google",
    searchAiBtn: "Buscar",
    askAiBtn: "Consultar con IA",
    askAiTitle: "Consulta con IA (Gemini gratuito en servidor)",
    askAiSubtitle: "Sin claves ni pagos · Respuestas reales del servidor en español",
    askAiPlaceholder: "Escribe tu pregunta para la IA...",
    askAiSend: "Enviar",
    askAiClear: "Limpiar chat",
    askAiClose: "Cerrar chat de IA",
    askAiFallbackNote: "Si prefieres, también puedes consultar en",
    askAiUnavailableError:
      "La IA no respondió en este momento. Tu búsqueda normal en DuckDuckGo/Google o por URL sigue funcionando.",
    askAiEmptyNotice: "Escribe una pregunta abajo para consultar con el servicio gratuito de IA de Sistemobile.",
    voiceLabel: "Buscar por voz",
    lensLabel: "Abrir Google Lens",
    liveMatchesTitle: "Puertas encontradas en el ecosistema",
    noMatchesText: "Ninguna puerta coincide en el ecosistema. Usa DuckDuckGo o Google arriba para buscar en la web.",
    sectionsHeading: "Secciones principales",
    sectionsSubheading: "Selecciona una sección para abrir sus puertas sin distracciones.",
    onlineLabel: "en línea",
    pendingLabel: "pendiente de publicar",
    doorsCountOne: "puerta",
    doorsCountMany: "puertas",
    openLink: "Abrir",
    internalOpen: "Abrir vista interna",
    nodesTitle: "Nodos del ecosistema SXcaner",
    nodesDesc: "Acceso directo a las aplicaciones activas del ecosistema y estado de publicación real.",
    browsersTitle: "Navegadores",
    browsersDesc: "Puertas de navegación pública, privada y estudio incógnito interno.",
    incognitoDemoTag: "DEMO · Interno · Privado",
    incognitoDesc:
      "Visor interno para abrir sitios públicos sin guardar historial en esta sesión. No ofrece anonimato total ni sustituye una VPN.",
    incognitoOpenBtn: "Incógnito SXwelft",
    studiosTitle: "Studios",
    studiosDesc: "Espacios de desarrollo, código y creación del ecosistema.",
    botsTitle: "Aeropuerto de bots",
    botsDesc: "Puerta oficial a la Nube de Datos y catálogo de bots y herramientas SXcaner.",
    botsOpenCatalog: "Ver catálogo interno de bots SXcaner",
    walletTitle: "👛 Billetera scaner",
    walletDemoTag: "DEMO",
    walletDesc: "Llave de entrada y centro de cuenta (complemento de MSNdigital). Sin dinero real.",
    walletBalance: "Saldo DEMO: 1,250.00 SXC (Simulado)",
    walletNoticeTitle: "Aviso de seguridad DEMO:",
    walletNoticeBody:
      "Demostración sin dinero real. No requiere billetera cripto real. Nunca compartas tu frase semilla ni tu llave privada.",
    walletStatsTitle: "Estadísticas diarias DEMO (Simuladas)",
    walletDemoOnly: "Sólo demostración",
    walletStatQueries: "Consultas IA",
    walletStatBots: "Bots Activos",
    walletStatLatency: "Latencia Prom.",
    walletStatTx: "Transacciones",
    walletSubscriptionTitle: "Suscripción y Cuenta",
    walletSubscriptionDesc: "Gestionar plan gratuito, apps en la nube y notificaciones",
    walletSubscriptionAction: "Ver →",
    toolsTitle: "Herramientas",
    toolsDesc: "Módulos integrados de Sistemobile, explorador de servidores públicos y tendencias.",
    toolsModulesTitle: "Módulos de Sistemobile",
    toolsWebTitle: "Acceso abierto a páginas externas y servidores públicos de la Web",
    toolsWebDesc:
      "Introduce cualquier dominio o endpoint público HTTP/HTTPS para leer su contenido, cabeceras y enlaces o abrirlo directamente.",
    toolsWebConsult: "Consultar servidor",
    toolsWebOpen: "Abrir web",
    toolsTrendingTitle: "Tendencias de búsquedas",
    toolsTrendingHint: "Clic para buscar",
    musaTitle: "Motor de Inteligencia Artificial Musa (Minomus✹)",
    musaAccountLine: "ga-meta@muse.ai · Cuenta: henrybojorquez24@gmail.com",
    musaDesc: "Conectada con sus archivos de Memoria (MEMORY.md) y Alma (SOUL.md).",
    musaMemoryPdf: "Memoria PDF",
    musaSoulPdf: "Alma PDF",
    musaPlaceholder: "Habla directo con Musa (ga-meta@muse.ai)...",
    musaSend: "Enviar",
    musaNotePlaceholder: "Añadir nota rápida a la memoria de sesión de Musa...",
    musaRemember: "Recordar",
    settingsTitle: "Ajustes",
    settingsDesc: "Personaliza los 8 estilos visuales, idioma ES/EN, tema, región, configuración y privacidad.",
    settingsStylesTitle: "8 Estilos visuales",
    settingsStylesDesc: "Cambian logo, fondo y acentos en inicio y secciones. Guardados localmente.",
    settingsLangTitle: "Idioma de la interfaz",
    settingsLangDesc: "Cambia entre Español (predeterminado) e English. Los nombres propios y enlaces no cambian.",
    settingsThemeTitle: "Tema del sistema",
    settingsThemeOn: "Tema oscuro: Activado",
    settingsThemeOff: "Tema oscuro: Desactivado",
    settingsRegionTitle: "Región de búsqueda",
    settingsConfigTitle: "Configuración de plataforma",
    settingsConfigBtn: "Configuración",
    settingsPrivacyBtn: "Privacidad",
    privacyTitle: "Privacidad y Seguridad · Sistemobile Blue",
    privacyBody:
      "Sistemobile Blue distingue entre Modo Privado (no guarda historial, memoria ni sincronización) y Nube privada (memoria y pestañas guardadas localmente o en tu cuenta si activas sync). El visor interno/proxy ayuda a leer sitios públicos, pero no garantiza anonimato total.",
    privacyOpenSecurity: "Abrir panel de Seguridad",
    tabsSync: "Pestañas sincronizadas",
    functionsDiag: "Cuadro de Funciones y Diagnóstico",
  },
  en: {
    brandSubtitle: "Sistemobile Blue",
    openPlatform: "Acceder INC",
    backHome: "← Back to home",
    searchPlaceholder: "Filter doors (Blue, studio, private, AI) or type URL / web search...",
    searchDuckDuckGo: "Search the web (DuckDuckGo)",
    searchGoogle: "Search on Google",
    searchAiBtn: "Search",
    askAiBtn: "Ask AI",
    askAiTitle: "AI Consultation (Free server-side Gemini)",
    askAiSubtitle: "No keys or payments · Real server responses",
    askAiPlaceholder: "Type your question for AI...",
    askAiSend: "Send",
    askAiClear: "Clear chat",
    askAiClose: "Close AI chat",
    askAiFallbackNote: "If you prefer, you can also consult at",
    askAiUnavailableError:
      "AI did not respond right now. Your normal DuckDuckGo/Google or URL search still works.",
    askAiEmptyNotice: "Type a question below to consult Sistemobile's free AI service.",
    voiceLabel: "Voice search",
    lensLabel: "Open Google Lens",
    liveMatchesTitle: "Matching ecosystem doors",
    noMatchesText: "No ecosystem door matches. Use DuckDuckGo or Google above to search the web.",
    sectionsHeading: "Main sections",
    sectionsSubheading: "Choose a section to open its doors without clutter.",
    onlineLabel: "online",
    pendingLabel: "pending publication",
    doorsCountOne: "door",
    doorsCountMany: "doors",
    openLink: "Open",
    internalOpen: "Open internal view",
    nodesTitle: "SXcaner Ecosystem Nodes",
    nodesDesc: "Direct access to active ecosystem apps and real publication status.",
    browsersTitle: "Browsers",
    browsersDesc: "Public, private, and internal incognito browser studio doors.",
    incognitoDemoTag: "DEMO · Internal · Private",
    incognitoDesc:
      "Internal viewer for public sites without saving history in this session. It does not guarantee total anonymity or replace a VPN.",
    incognitoOpenBtn: "Incógnito SXwelft",
    studiosTitle: "Studios",
    studiosDesc: "Ecosystem development, code, and creative workspaces.",
    botsTitle: "Bot Airport",
    botsDesc: "Official gateway to Data Cloud and SXcaner bot & tool catalog.",
    botsOpenCatalog: "View internal SXcaner bot catalog",
    walletTitle: "👛 Billetera scaner",
    walletDemoTag: "DEMO",
    walletDesc: "Entry key and account hub (MSNdigital companion). No real money.",
    walletBalance: "DEMO Balance: 1,250.00 SXC (Simulated)",
    walletNoticeTitle: "DEMO security notice:",
    walletNoticeBody:
      "Demonstration with no real money. No real crypto wallet required. Never share your seed phrase or private key.",
    walletStatsTitle: "Daily DEMO Statistics (Simulated)",
    walletDemoOnly: "Demonstration only",
    walletStatQueries: "AI Queries",
    walletStatBots: "Active Bots",
    walletStatLatency: "Avg Latency",
    walletStatTx: "Transactions",
    walletSubscriptionTitle: "Subscription & Account",
    walletSubscriptionDesc: "Manage free plan, cloud apps, and notifications",
    walletSubscriptionAction: "View →",
    toolsTitle: "Tools",
    toolsDesc: "Built-in Sistemobile modules, public web server explorer, and trending searches.",
    toolsModulesTitle: "Sistemobile Modules",
    toolsWebTitle: "Open access to external web pages and public servers",
    toolsWebDesc:
      "Enter any public HTTP/HTTPS domain or endpoint to inspect content, headers, and links or open it directly.",
    toolsWebConsult: "Inspect server",
    toolsWebOpen: "Open web",
    toolsTrendingTitle: "Trending searches",
    toolsTrendingHint: "Click to search",
    musaTitle: "Musa AI Engine (Minomus✹)",
    musaAccountLine: "ga-meta@muse.ai · Account: henrybojorquez24@gmail.com",
    musaDesc: "Connected with Memory (MEMORY.md) and Soul (SOUL.md) files.",
    musaMemoryPdf: "Memory PDF",
    musaSoulPdf: "Soul PDF",
    musaPlaceholder: "Talk directly with Musa (ga-meta@muse.ai)...",
    musaSend: "Send",
    musaNotePlaceholder: "Add a quick note to Musa session memory...",
    musaRemember: "Remember",
    settingsTitle: "Settings",
    settingsDesc: "Customize 8 visual styles, ES/EN language, dark theme, region, config, and privacy.",
    settingsStylesTitle: "8 Visual Styles",
    settingsStylesDesc: "Updates logo, background, and accents across home and sections. Saved locally.",
    settingsLangTitle: "Interface Language",
    settingsLangDesc: "Switch between Español (default) and English. Proper names and URLs stay unchanged.",
    settingsThemeTitle: "System Theme",
    settingsThemeOn: "Dark theme: Enabled",
    settingsThemeOff: "Dark theme: Disabled",
    settingsRegionTitle: "Search Region",
    settingsConfigTitle: "Platform Configuration",
    settingsConfigBtn: "Settings",
    settingsPrivacyBtn: "Privacy",
    privacyTitle: "Privacy & Security · SXcnet",
    privacyBody:
      "Sistemobile SXcnet protects your browsing with HTTPS encryption, private-network blocking in the public server explorer, and private local storage for Musa history (ga-meta@muse.ai · henrybojorquez24@gmail.com).",
    privacyOpenSecurity: "Open Security Panel",
    tabsSync: "Synced tabs",
    functionsDiag: "Platform Functions & Diagnostics",
  },
} as const;
