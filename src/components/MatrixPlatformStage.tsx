import { Cloud, Server } from "lucide-react";
import { FAVORITE_SHORTCUTS } from "../data/sistemobileData";
import { NavSection } from "../types";

interface MatrixPlatformStageProps {
  onNavigate: (section: NavSection, initialPrompt?: string) => void;
}

export function MatrixPlatformStage({ onNavigate }: MatrixPlatformStageProps) {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-sky-400/50 bg-slate-950 min-h-[280px] shadow-[0_0_28px_rgba(56,189,248,0.22)] flex flex-col justify-between p-5 text-white">
      {/* Subtle Sky-Blue Neon Matrix & Cloud Grid SVG Floor */}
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
          <linearGradient id="appleRainbow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#61BB46" />
            <stop offset="22%" stopColor="#61BB46" />
            <stop offset="22%" stopColor="#FDB827" />
            <stop offset="39%" stopColor="#FDB827" />
            <stop offset="39%" stopColor="#F5821F" />
            <stop offset="56%" stopColor="#F5821F" />
            <stop offset="56%" stopColor="#E03A3E" />
            <stop offset="73%" stopColor="#E03A3E" />
            <stop offset="73%" stopColor="#963D97" />
            <stop offset="87%" stopColor="#963D97" />
            <stop offset="87%" stopColor="#009DDC" />
            <stop offset="100%" stopColor="#009DDC" />
          </linearGradient>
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

      {/* Top Row: Network Platform Header */}
      <div className="relative z-10 flex items-center justify-between text-xs text-sky-200">
        <span className="flex items-center gap-1.5 font-medium">
          <Cloud className="w-3.5 h-3.5 text-sky-400" />
          Plataforma Red Nube
        </span>
        <span className="flex items-center gap-1.5 tabular-nums text-sky-300">
          <Server className="w-3.5 h-3.5 text-sky-400" />
          AI OS · 12 MB
        </span>
      </div>

      {/* Centerpiece: AI Logo + Apple iOS Original Colors Logo */}
      <div className="relative z-10 my-4 flex items-center justify-center gap-6">
        {/* AI Logo in Bright Sky-Blue Neon */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-16 h-16 rounded-2xl border border-sky-400/70 bg-slate-900/90 shadow-[0_0_22px_rgba(56,189,248,0.45)] flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-11 h-11" aria-label="Logo de IA">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#38BDF8" strokeWidth="2" strokeDasharray="6 3" />
              <path
                d="M32 10 L36 26 L52 32 L36 38 L32 54 L28 38 L12 32 L28 26 Z"
                fill="#38BDF8"
                opacity="0.22"
                stroke="#7DD3FC"
                strokeWidth="1.8"
              />
              <text
                x="32"
                y="37"
                textAnchor="middle"
                fill="#E0F2FE"
                fontSize="15"
                fontWeight="700"
                fontFamily="Outfit, sans-serif"
              >
                IA
              </text>
            </svg>
          </div>
          <span className="text-[11px] font-semibold text-sky-300">Núcleo IA</span>
        </div>

        {/* Original Apple iOS Rainbow Colors Emblem */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-16 h-16 rounded-2xl border border-sky-400/70 bg-slate-900/90 shadow-[0_0_22px_rgba(56,189,248,0.35)] flex items-center justify-center">
            <svg viewBox="0 0 170 200" className="w-10 h-11" aria-label="Apple iOS colores originales">
              <path
                d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.6-7.79-11.73-14.28-5.9-9.18-10.75-19.83-14.55-31.95-3.81-12.12-5.71-23.51-5.71-34.18 0-12.76 3.23-23.38 9.69-31.86 6.46-8.48 14.59-12.87 24.39-13.17 4.92 0 10.71 1.48 17.37 4.43 6.66 2.95 10.94 4.48 12.85 4.59 1.56 0 6.29-1.76 14.18-5.27 7.89-3.51 14.55-5.01 19.99-4.5 14.75 1.19 25.84 6.95 33.27 17.28-13.19 7.99-19.67 19.18-19.44 33.57.22 11.18 4.31 20.5 12.27 27.95 7.96 7.45 17.22 11.61 27.78 12.48-.76 2.52-1.6 4.97-2.51 7.36zM119.22 31.01c0 8.58-3.14 16.59-9.42 24.02-7.57 8.85-16.71 13.97-26.62 13.18-.17-1.02-.26-2.1-.26-3.23 0-8.24 3.55-17.07 9.86-24.22 3.16-3.62 7.16-6.64 12.01-9.06 4.85-2.42 9.45-3.75 13.81-4 .41 1.13.62 2.23.62 3.31z"
                fill="url(#appleRainbow)"
              />
            </svg>
          </div>
          <span className="text-[11px] font-semibold text-sky-300">Apple iOS</span>
        </div>
      </div>

      {/* Bottom Row: Quick Launch Tiles */}
      <div className="relative z-10 grid grid-cols-2 gap-2">
        {FAVORITE_SHORTCUTS.slice(0, 4).map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => onNavigate(item.targetSection, item.query)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900/80 backdrop-blur-md border border-sky-400/40 text-left hover:border-sky-300 hover:bg-sky-950/60 transition-colors"
          >
            <p className="text-xs font-semibold text-sky-100 truncate">{item.name}</p>
            <p className="text-[11px] text-sky-300/85 truncate">{item.subtitle}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
