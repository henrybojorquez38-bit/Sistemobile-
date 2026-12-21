import { useState } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  EyeOff,
  FolderPlus,
  Globe,
  Languages,
  Layers,
  Lock,
  Moon,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { BrowserTab, NavSection, TabGroup } from "../types";
import { PWAInstallButton } from "./PWAInstallControls";

interface TabsDrawerProps {
  open: boolean;
  onClose: () => void;
  tabs: BrowserTab[];
  groups: TabGroup[];
  activeTabId: string;
  onSelectTab: (tab: BrowserTab) => void;
  onCreateTab: (title: string, section: NavSection, groupId: string) => void;
  onCreateGroup: (name: string) => void;
  onDeleteTab: (id: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenTutorial: () => void;
  onOpenStartPage?: () => void;
  onNavigate?: (section: NavSection) => void;
  incognitoTabs: BrowserTab[];
  incognitoLocked: boolean;
  onUnlockIncognito: () => void;
  onOpenIncognitoTab: () => void;
  onSelectIncognitoTab: (tab: BrowserTab) => void;
  onCloseIncognitoTab: (id: string) => void;
  onCloseAllIncognitoTabs: () => void;
}

const GROUP_DOT_COLOR: Record<TabGroup["color"], string> = {
  cobalt: "bg-blue-600",
  emerald: "bg-emerald-600",
  amber: "bg-amber-500",
  slate: "bg-slate-500",
};

export function TabsDrawer({
  open,
  onClose,
  tabs,
  groups,
  activeTabId,
  onSelectTab,
  onCreateTab,
  onCreateGroup,
  onDeleteTab,
  darkMode,
  onToggleDarkMode,
  onOpenTutorial,
  onOpenStartPage,
  onNavigate,
  incognitoTabs,
  incognitoLocked,
  onUnlockIncognito,
  onOpenIncognitoTab,
  onSelectIncognitoTab,
  onCloseIncognitoTab,
  onCloseAllIncognitoTabs,
}: TabsDrawerProps) {
  const [newTabTitle, setNewTabTitle] = useState("");
  const [newTabSection, setNewTabSection] = useState<NavSection>("buscar");
  const [newTabGroup, setNewTabGroup] = useState(groups[0]?.id || "grp-work");
  const [newGroupName, setNewGroupName] = useState("");
  const [groupBoxOpen, setGroupBoxOpen] = useState(false);
  const [expandedGroupIds, setExpandedGroupIds] = useState<Record<string, boolean>>({});

  const toggleGroupExpanded = (groupId: string) => {
    setExpandedGroupIds((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
    setNewTabGroup(groupId);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col justify-between overflow-y-auto">
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Pestañas y Dispositivos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {tabs.length} pestañas sincronizadas en {groups.length} grupos
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {onOpenStartPage && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStartPage();
                  }}
                  className="min-h-[44px] px-3 rounded-xl border border-amber-400/50 bg-amber-500/10 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 whitespace-nowrap shrink-0"
                >
                  Inicio SXcnet
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTutorial();
                }}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Tutorial
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="Cambiar tema claro u oscuro"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar panel de pestañas"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Alternar pestañas -> Pestañas de incógnito (Skaner INC-cr) */}
          <div className="rounded-2xl border border-purple-500/40 bg-slate-950 text-slate-100 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <EyeOff className="w-4 h-4 text-purple-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    Pestañas de incógnito · Skaner INC-cr
                  </p>
                  <p className="text-[11px] text-purple-200/75 truncate">
                    Alternar pestañas ({incognitoTabs.length} activas) · Incógnito-Cloud Run
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenIncognitoTab();
                  onClose();
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition-colors whitespace-nowrap shrink-0"
              >
                + Nueva incógnito
              </button>
            </div>

            {incognitoTabs.length > 0 && (
              incognitoLocked ? (
                <div className="rounded-xl border border-purple-500/30 bg-slate-900 p-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    Pestañas bloqueadas al salir
                  </span>
                  <button
                    type="button"
                    onClick={onUnlockIncognito}
                    className="min-h-[34px] px-3 rounded-lg bg-purple-600 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    Desbloquear
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {incognitoTabs.map((tab) => (
                    <div
                      key={tab.id}
                      className="rounded-xl border border-purple-500/30 bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectIncognitoTab(tab);
                          onClose();
                        }}
                        className="flex-1 text-left min-w-0"
                      >
                        <p className="text-xs font-semibold text-white truncate">{tab.title}</p>
                        <p className="text-[11px] text-purple-300/75 truncate">
                          Skaner INC-cr · Sesión privada temporal
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCloseIncognitoTab(tab.id)}
                        aria-label={`Cerrar pestaña de incógnito ${tab.title}`}
                        className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                      >
                        <span>Cerrar</span>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={onCloseAllIncognitoTabs}
                    className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
                  >
                    Cerrar todas las pestañas de incógnito
                  </button>
                </div>
              )
            )}
          </div>

          {/* Button to open the "Nueva pestaña en grupo" box */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setGroupBoxOpen((prev) => !prev)}
              aria-expanded={groupBoxOpen}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-blue-500/40 bg-blue-50 dark:bg-sky-950/50 text-slate-900 dark:text-white text-sm font-semibold flex items-center justify-between gap-3 hover:bg-blue-100/80 dark:hover:bg-sky-900/50 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                <span>Nueva pestaña en grupo</span>
              </span>
              <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300 tabular-nums">
                <span>{groups.length} grupos</span>
                {groupBoxOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            {groupBoxOpen && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-5">
                {/* At the very top of the box: Create Tab Group bar + button */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newGroupName.trim();
                    if (!trimmed) return;
                    onCreateGroup(trimmed);
                    setNewGroupName("");
                  }}
                  className="flex items-center gap-2 pb-4 border-b border-slate-200 dark:border-slate-800"
                >
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="Nuevo grupo de pestañas..."
                    className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    <FolderPlus className="w-4 h-4" />
                    Crear grupo
                  </button>
                </form>

                {/* Create Tab inside group */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newTabTitle.trim()) return;
                    onCreateTab(newTabTitle.trim(), newTabSection, newTabGroup);
                    setExpandedGroupIds((prev) => ({ ...prev, [newTabGroup]: true }));
                    setNewTabTitle("");
                  }}
                  className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-slate-800"
                >
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Abrir pestaña en grupo</p>
                  <input
                    type="text"
                    value={newTabTitle}
                    onChange={(e) => setNewTabTitle(e.target.value)}
                    placeholder="Título (ej. Vuelos Madrid)"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newTabSection}
                      onChange={(e) => setNewTabSection(e.target.value as NavSection)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="buscar">Buscar</option>
                      <option value="ia">Modo IA</option>
                      <option value="lens">Lens</option>
                      <option value="traductor">Traductor</option>
                      <option value="seguridad">Seguridad</option>
                      <option value="studio">Studio Apps</option>
                      <option value="aihub">Hub IA y PDF</option>
                    </select>
                    <select
                      value={newTabGroup}
                      onChange={(e) => setNewTabGroup(e.target.value)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    >
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[42px] rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Abrir pestaña
                  </button>
                </form>

                {/* Groups integrated inside the box as interactive group buttons (Trabajo, Viaje y Traducción, Lectura, and user-created groups) */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Grupos guardados ({groups.length})
                  </p>
                  {groups.map((group) => {
                    const groupTabs = tabs.filter((t) => t.groupId === group.id);
                    const isExpanded = Boolean(expandedGroupIds[group.id]);
                    return (
                      <div
                        key={group.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleGroupExpanded(group.id)}
                          aria-expanded={isExpanded}
                          className="w-full min-h-[46px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                        >
                          <span className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                            <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${GROUP_DOT_COLOR[group.color]}`} />
                            <span>{group.name}</span>
                          </span>
                          <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>{groupTabs.length}</span>
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="p-2.5 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2 bg-slate-50/70 dark:bg-slate-950/60">
                            {groupTabs.length === 0 ? (
                              <p className="text-xs text-slate-500 dark:text-slate-400 px-2 py-2">
                                Sin pestañas en este grupo. Selecciona «{group.name}» arriba para agregar una.
                              </p>
                            ) : (
                              groupTabs.map((tab) => {
                                const isActive = tab.id === activeTabId;
                                return (
                                  <div
                                    key={tab.id}
                                    className={`rounded-xl border p-3 flex items-center justify-between gap-2 transition-colors ${
                                      isActive
                                        ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSelectTab(tab);
                                        onClose();
                                      }}
                                      className="flex-1 text-left min-w-0 min-h-[40px]"
                                    >
                                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                        {tab.title}
                                      </p>
                                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {tab.device} · {tab.section}
                                      </p>
                                    </button>

                                    {tabs.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => onDeleteTab(tab.id)}
                                        aria-label="Cerrar pestaña"
                                        className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Browser & Platform Controls integrated inside top-right drawer */}
          {onNavigate && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Botones y accesos de la plataforma
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("studio");
                    onClose();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-2"
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <span className="truncate">Studio Apps</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("aistudio");
                    onClose();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 flex items-center gap-2"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span className="truncate">AIStudio Móvil</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("aihub");
                    onClose();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Globe className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <span className="truncate">Hub IA y PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("ia");
                    onClose();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">Modo IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("lens");
                    onClose();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">Google Lens</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("traductor");
                    onClose();
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">Traductor</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate("seguridad");
                    onClose();
                  }}
                  className="col-span-2 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">Seguridad</span>
                </button>
              </div>

              <div className="pt-1">
                <PWAInstallButton />
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
