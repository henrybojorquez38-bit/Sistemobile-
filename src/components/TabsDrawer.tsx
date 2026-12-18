import { useState } from "react";
import { FolderPlus, Layers, Moon, Plus, Sun, Trash2, X } from "lucide-react";
import { BrowserTab, NavSection, TabGroup } from "../types";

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
}: TabsDrawerProps) {
  const [newTabTitle, setNewTabTitle] = useState("");
  const [newTabSection, setNewTabSection] = useState<NavSection>("buscar");
  const [newTabGroup, setNewTabGroup] = useState(groups[0]?.id || "grp-work");
  const [newGroupName, setNewGroupName] = useState("");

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

          {/* Create Tab */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTabTitle.trim()) return;
              onCreateTab(newTabTitle.trim(), newTabSection, newTabGroup);
              setNewTabTitle("");
            }}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5"
          >
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Nueva pestaña en grupo</p>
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
                className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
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
                className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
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

          {/* Groups List */}
          <div className="space-y-5">
            {groups.map((group) => {
              const groupTabs = tabs.filter((t) => t.groupId === group.id);
              return (
                <div key={group.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-sm ${GROUP_DOT_COLOR[group.color]}`} />
                      {group.name}
                    </span>
                    <span className="text-slate-400 tabular-nums">{groupTabs.length}</span>
                  </div>

                  <div className="space-y-2">
                    {groupTabs.map((tab) => {
                      const isActive = tab.id === activeTabId;
                      return (
                        <div
                          key={tab.id}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-2 transition-colors ${
                            isActive
                              ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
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
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Create Tab Group */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newGroupName.trim()) return;
              onCreateGroup(newGroupName.trim());
              setNewGroupName("");
            }}
            className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800"
          >
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Nuevo grupo de pestañas..."
              className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <button
              type="submit"
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              Crear grupo
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
