import { ReactNode, useState } from "react";
import { ArrowRight, Globe, X } from "lucide-react";
import { FAVORITE_SHORTCUTS } from "../data/sistemobileData";
import { NavSection } from "../types";

interface MatrixPlatformStageProps {
  onNavigate: (section: NavSection, initialPrompt?: string) => void;
  topActions?: ReactNode;
  children?: ReactNode;
}

export function MatrixPlatformStage({ onNavigate, topActions, children }: MatrixPlatformStageProps) {
  const [appsMenuOpen, setAppsMenuOpen] = useState(false);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-sky-400/50 bg-slate-950/75 backdrop-blur-sm min-h-[360px] md:min-h-[410px] shadow-[0_0_28px_rgba(56,189,248,0.22)] flex flex-col justify-between p-5 md:p-7 text-white">
      {/* Subtle Sky-Blue Neon Matrix & Cloud Grid SVG Floor (Preserved Unchanged) */}
      <svg
        viewBox="0 0 400 280"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="skyNeonGlow" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#0EA5E9" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
          </radialGradient>
        </defs>

        <rect width="400" height="280" fill="url(#skyNeonGlow)" />

        {/* Falling ★ stars */}
        <text x="36" y="38" fill="#7DD3FC" fontSize="13" opacity="0.85">★</text>
        <text x="112" y="24" fill="#E0F2FE" fontSize="10" opacity="0.7">★</text>
        <text x="275" y="34" fill="#38BDF8" fontSize="14" opacity="0.9">★</text>
        <text x="348" y="64" fill="#BAE6FD" fontSize="11" opacity="0.8">★</text>
        <text x="64" y="92" fill="#38BDF8" fontSize="9" opacity="0.65">★</text>
        <text x="316" y="108" fill="#7DD3FC" fontSize="12" opacity="0.75">★</text>

        {/* Cloud Server Network Platform Perspective Floor */}
        <g stroke="#38BDF8" strokeWidth="1" opacity="0.45">
          <line x1="0" y1="185" x2="400" y2="185" strokeWidth="1.5" opacity="0.85" />
          <line x1="0" y1="205" x2="400" y2="205" />
          <line x1="0" y1="230" x2="400" y2="230" />
          <line x1="0" y1="262" x2="400" y2="262" />
          <line x1="200" y1="185" x2="20" y2="280" />
          <line x1="200" y1="185" x2="95" y2="280" />
          <line x1="200" y1="185" x2="160" y2="280" />
          <line x1="200" y1="185" x2="240" y2="280" />
          <line x1="200" y1="185" x2="305" y2="280" />
          <line x1="200" y1="185" x2="380" y2="280" />
        </g>

        {/* Cloud Server Nodes */}
        <rect x="44" y="171" width="46" height="14" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
        <rect x="310" y="171" width="46" height="14" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
      </svg>

      {/* Layered Background Image over the existing Matrix Cloud background */}
      <img
        src="/assets/aistudio/sxcaneri_navg_logo.webp"
        alt="SXcaneri internet navg."
        className="absolute inset-0 w-full h-full object-contain object-center opacity-85 pointer-events-none select-none"
      />

      {/* Top Row: Gothic Matrix Silver-Chrome Neon Title + 🌐 Shortcuts Menu Button */}
      <div className="relative z-20 w-full flex flex-wrap items-center justify-center gap-3 pt-1 pb-4">
        <h1 className="font-gothic-matrix chrome-neon-silver text-3xl sm:text-5xl md:text-6xl font-black tracking-wider leading-tight select-none text-center">
          Sistemobile Blue
        </h1>

        <button
          type="button"
          onClick={() => setAppsMenuOpen((prev) => !prev)}
          aria-expanded={appsMenuOpen}
          aria-label="Abrir accesos del ecosistema"
          title="Accesos Sistemobile Blue"
          className="min-h-[42px] min-w-[42px] px-3 py-2 rounded-full border border-sky-400/60 bg-slate-900/85 hover:bg-sky-950/90 backdrop-blur-md shadow-[0_0_16px_rgba(56,189,248,0.45)] flex items-center justify-center text-lg transition-transform active:scale-95 shrink-0"
        >
          <span>🌐</span>
        </button>
      </div>

      {/* Box opened by 🌐 button: Hub IA y PDF, Modo IA, Google Lens, Traductor, Seguridad, Studio Apps */}
      {appsMenuOpen && (
        <div className="relative z-20 w-full max-w-2xl mx-auto mb-4 rounded-2xl border border-sky-400/50 bg-slate-950/95 backdrop-blur-md p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-sky-400/25 pb-2">
            <span className="text-xs font-semibold text-sky-200 flex items-center gap-1.5">
              <span>🌐</span> Accesos rápidos
            </span>
            <button
              type="button"
              onClick={() => setAppsMenuOpen(false)}
              aria-label="Cerrar accesos"
              className="min-h-[32px] min-w-[32px] rounded-lg border border-sky-400/30 text-sky-200 hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {FAVORITE_SHORTCUTS.map((app) => (
              <button
                key={app.name}
                type="button"
                onClick={() => {
                  setAppsMenuOpen(false);
                  onNavigate(app.targetSection, app.query);
                }}
                className="min-h-[72px] p-3 rounded-xl border border-sky-400/35 bg-slate-900/90 hover:border-sky-300 hover:bg-sky-950/60 text-left transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <ArrowRight className="w-3 h-3 text-sky-300/70" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white truncate">{app.name}</p>
                  <p className="text-[11px] text-sky-300/85 truncate">{app.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Area inside Box: Top Actions above Search Bar + Browser Search Omnibox */}
      <div className="relative z-30 w-full max-w-3xl mx-auto mt-auto pt-6 space-y-3">
        <div className="relative z-30">{topActions}</div>
        <div className="relative z-20">{children}</div>
      </div>
    </div>
  );
}
