export type NavSection = "buscar" | "ia" | "lens" | "traductor" | "seguridad" | "studio" | "aihub" | "aistudio" | "welft";

export interface GroundingSource {
  title: string;
  uri: string;
}

export type MatrixBackgroundId =
  | "classic"
  | "inferno"
  | "los_angeles"
  | "cod_lobby"
  | "universe"
  | "underwater"
  | "dimension_3d"
  | "studio_digital"
  | "aurora_night";

export type SearchCategoryTab =
  | "all"
  | "ai_assistant"
  | "superagent"
  | "private_search"
  | "images"
  | "videos"
  | "short_videos"
  | "location"
  | "files"
  | "nodes"
  | "finance"
  | "commands"
  | "memes"
  | "styles"
  | "web"
  | "books"
  | "news";

export interface SearchResponseData {
  answer: string;
  sources: GroundingSource[];
  goMode: boolean;
  deepAiMode?: boolean;
  searchTab?: SearchCategoryTab;
  language: string;
  metrics: {
    deliveredKb: number;
    baselineKb: number;
    savedPercent: number;
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  sources?: GroundingSource[];
  timestamp: string;
}

export interface OsTask {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  groupId: string;
  section: NavSection;
  device: string;
  isIncognito?: boolean;
}

export interface BrowsingHistoryEntry {
  id: string;
  title: string;
  section: NavSection;
  url: string;
  timestamp: string;
  dayKey: string;
}

export interface FavoriteBookmark {
  id: string;
  title: string;
  url: string;
  section: NavSection;
  savedAt: string;
}

export interface UniversalDownloadRecord {
  id: string;
  filename: string;
  format: string;
  mimeType: string;
  sizeLabel: string;
  savedAt: string;
  contentPreview: string;
}

export interface SystemEvolutionReport {
  summary: string;
  competitiveEdge: string;
  architectureIdeas: string[];
  learningCuriosities: string[];
  timestamp: string;
}

export interface TabGroup {
  id: string;
  name: string;
  color: "cobalt" | "emerald" | "amber" | "slate";
}

export interface SavedPassword {
  id: string;
  site: string;
  username: string;
  password: string;
  updatedAt: string;
}

export interface AutofillAddress {
  id: string;
  label: string;
  fullName: string;
  street: string;
  cityPostal: string;
  phone: string;
}

export interface AutofillCard {
  id: string;
  alias: string;
  brand: string;
  last4: string;
  expiry: string;
  holder: string;
}

export interface GreetingCardPreset {
  id: string;
  category: string;
  headline: string;
  message: string;
  palette: "cobalt" | "emerald" | "amber" | "rose";
}

export interface AiMemoryItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface AiOsExecutedAction {
  name: "open_app" | "create_task" | "toggle_setting" | "save_memory" | "open_tab";
  args: Record<string, unknown>;
  summary: string;
}

export interface AiOsMessage {
  id: string;
  role: "user" | "model";
  content: string;
  imagePreview?: string;
  executedActions?: AiOsExecutedAction[];
  sources?: GroundingSource[];
  timestamp: string;
}

export interface MsnNotificationSettings {
  ownerId: string;
  channel: "msncorreodigital";
  email: string;
  supportEmail: string;
  subscribed: boolean;
  topics: string[];
  pushPermission: NotificationPermission | "unsupported";
  fcmToken?: string;
  updatedAtMs?: number;
}

export interface MsnInboxMessage {
  id: string;
  ownerId: string;
  sender: string;
  category: "security" | "cloud_update" | "support_ai" | "ecosystem";
  subject: string;
  body: string;
  read: boolean;
  createdAtMs: number;
}

export interface AiHubItem {
  id: string;
  kind: "paper" | "model" | "dataset" | "space";
  title: string;
  subtitle: string;
  summary: string;
  arxivId?: string;
  repoId?: string;
  pdfUrl?: string;
  externalUrl: string;
  likes: number;
  downloads: number;
  publishedAt: string;
  tags: string[];
  fileHint: ".pdf" | ".parquet" | ".safetensors" | ".zip";
}

export interface AiHubDownloadItem {
  id: string;
  title: string;
  filename: string;
  format: ".pdf" | ".parquet" | ".safetensors" | ".zip" | string;
  sizeLabel: string;
  sourceUrl: string;
  arxivId?: string;
  kind?: "paper" | "model" | "dataset" | "space";
  status: "completed" | "queued";
  savedAt: string;
  isoDate?: string;
}

export interface AiHubQueryMetric {
  id: string;
  tab: "papers" | "models" | "datasets" | "spaces" | "files" | "arxivit";
  query: string;
  latencyMs: number;
  resultCount: number;
  cached: boolean;
  timestamp: string;
  isoDate: string;
}

export interface ArxivItPaper {
  id: string;
  arxivId: string;
  title: string;
  authors: string[];
  summary: string;
  publishedAt: string;
  updatedAt: string;
  primaryCategory: string;
  categories: string[];
  pdfUrl: string;
  absUrl: string;
  isLast7Days: boolean;
  offlinePdfCached?: boolean;
}

export interface AiStudioModelOption {
  id: string;
  name: string;
  provider: "Google Gemini" | "GitHub Copilot" | "xAI Grok" | "Meta AI Muse" | "Chatbot API";
  engineModel: "gemini-4-hydrogen" | "gemini-3.1-flash-lite";
  contextWindow: string;
  specialty: string;
  defaultSystemHint: string;
}

export interface AiStudioChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  sources?: GroundingSource[];
  latencyMs?: number;
  modelName?: string;
  timestamp: string;
}

export interface AiStudioChatSession {
  id: string;
  title: string;
  sessionUrl: string;
  modelId: string;
  systemInstruction: string;
  temperature: number;
  useSearch: boolean;
  messages: AiStudioChatMessage[];
  updatedAt: string;
  updatedAtMs: number;
}

export interface AiStudioPromptNote {
  id: string;
  title: string;
  content: string;
  kind: "prompt" | "system" | "note";
  updatedAt: string;
}

export interface WebExploreResult {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  ok: boolean;
  contentType: string;
  serverHeader: string;
  latencyMs: number;
  title: string;
  description: string;
  previewText: string;
  links: Array<{ label: string; uri: string }>;
}

export interface MuseMessage {
  id: string;
  role: "user" | "model";
  content: string;
  sources?: GroundingSource[];
  latencyMs?: number;
  timestamp: string;
}

export type StudioMinomusProvider = "skaner" | "sistemobile" | "google";

export interface StudioMinomusSession {
  token: string;
  provider: StudioMinomusProvider;
  accountLabel: string;
  maskedReference: string;
  confirmedInSettings: boolean;
  maskedPhone?: string;
  countryCode?: string;
  wwsmobileUrl: string;
  welcomeMessage?: string;
  welcomePreparedAt?: string;
}

