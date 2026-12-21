import { useEffect, useRef } from "react";
import { MatrixBackgroundId } from "../types";

export interface MatrixBackgroundMeta {
  id: MatrixBackgroundId;
  number: string;
  name: string;
  description: string;
  previewClass: string;
}

export const MATRIX_BACKGROUNDS: MatrixBackgroundMeta[] = [
  {
    id: "classic",
    number: "0",
    name: "Matrix Azul Clásico",
    description: "Lluvia digital azul cielo y red de servidores en la nube.",
    previewClass: "from-slate-950 via-sky-950 to-sky-600/40",
  },
  {
    id: "inferno",
    number: "1",
    name: "Infierno Matrix & Telemetría",
    description: "Llamas de fuego ígneo, código Matrix rojo y telemetría en vivo.",
    previewClass: "from-stone-950 via-red-950 to-orange-600/50",
  },
  {
    id: "los_angeles",
    number: "2",
    name: "Los Ángeles Tiempo Real",
    description: "Ciudad real con cambios de día, atardecer, noche y clima en vivo.",
    previewClass: "from-sky-900 via-amber-700/40 to-slate-950",
  },
  {
    id: "cod_lobby",
    number: "3",
    name: "Lobby Call of Duty",
    description: "Portada táctica con Minotauro, Artery, Ghost y Charly en escuadrón.",
    previewClass: "from-zinc-950 via-amber-950/60 to-stone-900",
  },
  {
    id: "universe",
    number: "4",
    name: "Universo & Estrellas Fugaces",
    description: "Nebulosa profunda del cosmos con lluvia continua de estrellas fugaces.",
    previewClass: "from-slate-950 via-indigo-950 to-fuchsia-950/60",
  },
  {
    id: "underwater",
    number: "5",
    name: "Fondo Marino & Barco Hundido",
    description: "Tomas reales submarinas con rayos de luz, burbujas y navío hundido.",
    previewClass: "from-slate-950 via-cyan-950 to-teal-900/50",
  },
  {
    id: "dimension_3d",
    number: "6",
    name: "Dimensión 3D Verde Neón",
    description: "Cubos y cuadros espaciales en 3D con perspectiva verde Matrix neón.",
    previewClass: "from-black via-emerald-950 to-green-600/40",
  },
  {
    id: "studio_digital",
    number: "7",
    name: "Internet «S D» Studio Digital",
    description: "Emblema orbital S D con Studio Digital en neón diamante brillante.",
    previewClass: "from-slate-950 via-cyan-950 to-sky-400/35",
  },
  {
    id: "aurora_night",
    number: "8",
    name: "Cielo Nocturno & Aurora",
    description: "Noche profunda con visión de aura boreal y movimientos estelares.",
    previewClass: "from-slate-950 via-emerald-950/70 to-violet-950/70",
  },
];

interface MatrixCloudBackdropProps {
  enabled: boolean;
  themeId?: MatrixBackgroundId;
}

const COD_SQUAD_CALLOUTS = ["MINOTAURO", "ARTERY", "GHOST", "CHARLY"];

export function MatrixCloudBackdrop({ enabled, themeId = "classic" }: MatrixCloudBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let rafId = 0;
    let tick = 0;

    // Matrix drops
    const fontSize = 15;
    let columns = Math.max(12, Math.floor(width / 22));
    let drops: number[] = Array.from({ length: columns }, () => Math.random() * -40);

    // Classic stars / space stars
    let stars = Array.from({ length: 95 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0.4 + Math.random() * 1.4,
      speed: 1.2 + Math.random() * 2.4,
      size: 1 + Math.random() * 2.4,
      alpha: 0.35 + Math.random() * 0.65,
    }));

    // Shooting stars (universe)
    const shootingStars = Array.from({ length: 7 }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.45),
      vx: 7 + Math.random() * 7,
      vy: 3 + Math.random() * 4,
      len: 70 + Math.random() * 80,
      life: Math.random() * 120,
    }));

    // Inferno embers / flames
    const embers = Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: height * (0.65 + Math.random() * 0.4),
      vy: 1.4 + Math.random() * 3.2,
      vx: (Math.random() - 0.5) * 1.2,
      radius: 2 + Math.random() * 5,
      heat: Math.random(),
    }));

    // Underwater bubbles
    const bubbles = Array.from({ length: 48 }, () => ({
      x: Math.random() * width,
      y: height * Math.random(),
      vy: 0.7 + Math.random() * 1.8,
      r: 1.5 + Math.random() * 4.5,
      wobble: Math.random() * Math.PI * 2,
    }));

    // 3D neon green cubes
    const cubes = Array.from({ length: 18 }, (_, idx) => ({
      x: ((idx % 6) - 2.5) * (width / 5.5),
      y: (Math.floor(idx / 6) - 1) * (height / 3.4),
      z: 180 + (idx % 5) * 90,
      size: 28 + (idx % 3) * 14,
      rot: idx * 0.4,
    }));

    // Rain drops for LA dynamic weather & Matrix
    const weatherDrops = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 10 + Math.random() * 14,
      speed: 6 + Math.random() * 5,
    }));

    const chars = "01アイウエオカキクケコサシスセソIA★CLOUDNET";
    let gridOffset = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      columns = Math.max(12, Math.floor(width / 22));
      drops = Array.from({ length: columns }, (_, i) => drops[i] ?? Math.random() * -30);
      stars = stars.map((s) => ({ ...s, x: Math.random() * width, y: Math.random() * height }));
    };

    window.addEventListener("resize", handleResize);

    const drawGridFloor = (
      offset: number,
      horizonRatio: number,
      lineColor: string,
      glowTop: string,
      glowMid: string
    ) => {
      const horizonY = height * horizonRatio;
      const centerX = width * 0.5;

      const grad = ctx.createLinearGradient(0, horizonY - 50, 0, height);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.2, glowTop);
      grad.addColorStop(0.6, glowMid);
      grad.addColorStop(1, "rgba(2, 6, 23, 0.96)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, horizonY - 50, width, height - horizonY + 50);

      ctx.save();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      for (let i = -18; i <= 18; i++) {
        ctx.beginPath();
        ctx.moveTo(centerX + i * 16, horizonY);
        ctx.lineTo(centerX + i * (width / 10), height);
        ctx.stroke();
      }
      const rows = 14;
      for (let r = 0; r < rows; r++) {
        const t = ((r + offset) % rows) / rows;
        const y = horizonY + Math.pow(t, 1.9) * (height - horizonY);
        ctx.globalAlpha = 0.2 + t * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawClassic = (animate: boolean) => {
      ctx.fillStyle = animate ? "rgba(2, 6, 23, 0.24)" : "rgb(2, 6, 23)";
      ctx.fillRect(0, 0, width, height);

      ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const x = i * 22;
        const y = drops[i] * fontSize;
        const char = chars[Math.floor(Math.random() * chars.length)];
        if (y > 0 && y < height * 0.72) {
          ctx.fillStyle = char === "★" ? "rgba(224, 242, 254, 0.95)" : "rgba(56, 189, 248, 0.55)";
          ctx.fillText(char, x, y);
        }
        if (animate) {
          if (y > height * 0.72 && Math.random() > 0.97) drops[i] = 0;
          drops[i] += 0.55;
        }
      }

      for (const star of stars.slice(0, 34)) {
        ctx.save();
        ctx.font = `700 ${10 + star.size * 2.5}px sans-serif`;
        ctx.fillStyle = `rgba(125, 211, 252, ${star.alpha})`;
        ctx.shadowColor = "rgba(56, 189, 248, 0.95)";
        ctx.shadowBlur = 10;
        ctx.fillText("★", star.x, star.y);
        ctx.restore();
        if (animate) {
          star.y += star.speed;
          if (star.y > height * 0.76) {
            star.y = -20;
            star.x = Math.random() * width;
          }
        }
      }

      drawGridFloor(gridOffset, 0.62, "rgba(56, 189, 248, 0.35)", "rgba(56,189,248,0.22)", "rgba(14,165,233,0.14)");
    };

    const drawInferno = (animate: boolean) => {
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "rgba(18, 4, 4, 0.36)");
      bg.addColorStop(0.65, "rgba(69, 10, 10, 0.34)");
      bg.addColorStop(1, "rgba(154, 52, 18, 0.45)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Fiery Matrix rain
      ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const x = i * 22;
        const y = drops[i] * fontSize;
        const char = chars[Math.floor(Math.random() * chars.length)];
        if (y > 0 && y < height * 0.85) {
          ctx.fillStyle = i % 3 === 0 ? "rgba(251, 146, 60, 0.78)" : "rgba(239, 68, 68, 0.58)";
          ctx.fillText(char, x, y);
        }
        if (animate) {
          if (y > height * 0.85 && Math.random() > 0.96) drops[i] = 0;
          drops[i] += 0.62;
        }
      }

      // Rising fire plumes / embers
      for (const e of embers) {
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.radius * 5);
        g.addColorStop(0, e.heat > 0.5 ? "rgba(254, 240, 138, 0.85)" : "rgba(251, 146, 60, 0.78)");
        g.addColorStop(0.45, "rgba(220, 38, 38, 0.35)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 5, 0, Math.PI * 2);
        ctx.fill();
        if (animate) {
          e.y -= e.vy;
          e.x += Math.sin(tick * 0.04 + e.heat * 8) * 0.8 + e.vx;
          if (e.y < height * 0.25) {
            e.y = height + 20;
            e.x = Math.random() * width;
          }
        }
      }

      // Telemetry Oscilloscope & HUD
      ctx.save();
      ctx.strokeStyle = "rgba(251, 146, 60, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 18) {
        const y = height * 0.84 + Math.sin(x * 0.025 + tick * 0.08) * 18 + Math.cos(x * 0.06 - tick * 0.05) * 9;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = "rgba(254, 215, 170, 0.72)";
      ctx.font = `600 11px "JetBrains Mono", monospace`;
      ctx.fillText(`TELEMETRÍA NÚCLEO · FLUX ${(740 + Math.sin(tick * 0.05) * 18).toFixed(1)}°C`, 20, height - 22);
      ctx.restore();
    };

    const drawLosAngeles = (animate: boolean) => {
      const now = new Date();
      const hour = now.getHours() + now.getMinutes() / 60;
      const isNight = hour >= 20 || hour < 5.5;
      const isTwilight = (hour >= 5.5 && hour < 7.5) || (hour >= 17.5 && hour < 20);
      // Weather cycle synced smoothly every few minutes of real time: clear / coastal mist / light rain
      const weatherPhase = Math.floor(now.getMinutes() / 15) % 3;

      const sky = ctx.createLinearGradient(0, 0, 0, height);
      if (isNight) {
        sky.addColorStop(0, "#020617");
        sky.addColorStop(0.55, "#0f172a");
        sky.addColorStop(1, "#1e1b4b");
      } else if (isTwilight) {
        sky.addColorStop(0, "#1e1b4b");
        sky.addColorStop(0.45, "#9d174d");
        sky.addColorStop(0.75, "#ea580c");
        sky.addColorStop(1, "#0f172a");
      } else {
        sky.addColorStop(0, "#0284c7");
        sky.addColorStop(0.6, "#38bdf8");
        sky.addColorStop(1, "#0f172a");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Sun / Moon & Stars
      if (isNight) {
        for (const s of stars) {
          ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha * 0.8})`;
          ctx.fillRect(s.x, s.y * 0.65, s.size, s.size);
        }
        ctx.fillStyle = "rgba(248, 250, 252, 0.9)";
        ctx.beginPath();
        ctx.arc(width * 0.82, height * 0.18, 28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sunY = isTwilight ? height * 0.56 : height * 0.2;
        const sunGrad = ctx.createRadialGradient(width * 0.78, sunY, 8, width * 0.78, sunY, 88);
        sunGrad.addColorStop(0, "rgba(254, 249, 195, 0.95)");
        sunGrad.addColorStop(0.4, isTwilight ? "rgba(251, 146, 60, 0.55)" : "rgba(253, 224, 71, 0.35)");
        sunGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(width * 0.78, sunY, 88, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting clouds (weather indicator)
      for (let c = 0; c < 6; c++) {
        const cx = ((c * 280 + tick * (0.35 + (c % 2) * 0.2)) % (width + 240)) - 120;
        const cy = height * (0.14 + (c % 3) * 0.08);
        ctx.fillStyle = isNight ? "rgba(148, 163, 184, 0.14)" : "rgba(255, 255, 255, 0.22)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 85, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Downtown Los Angeles Skyline Silhouette (Wilshire Grand + US Bank Tower + City Hall)
      const baseLine = height * 0.82;
      const buildings = [
        { x: 0.05, w: 0.06, h: 0.24 },
        { x: 0.13, w: 0.07, h: 0.31 },
        { x: 0.23, w: 0.06, h: 0.26 },
        { x: 0.33, w: 0.07, h: 0.42 }, // US Bank silhouette
        { x: 0.42, w: 0.065, h: 0.49 }, // Wilshire Grand spire
        { x: 0.51, w: 0.07, h: 0.34 },
        { x: 0.61, w: 0.06, h: 0.29 },
        { x: 0.7, w: 0.08, h: 0.36 },
        { x: 0.81, w: 0.06, h: 0.25 },
        { x: 0.89, w: 0.07, h: 0.21 },
      ];
      ctx.fillStyle = isNight || isTwilight ? "#090d1a" : "#0f172a";
      buildings.forEach((b, idx) => {
        const bx = width * b.x;
        const bw = width * b.w;
        const bh = height * b.h;
        ctx.fillRect(bx, baseLine - bh, bw, bh + height * 0.2);
        if (idx === 4) {
          ctx.fillRect(bx + bw * 0.46, baseLine - bh - 34, 3, 34);
        }
        // Lit windows at dusk/night
        if (isNight || isTwilight) {
          ctx.fillStyle = "rgba(253, 224, 71, 0.5)";
          for (let wy = baseLine - bh + 14; wy < baseLine - 16; wy += 16) {
            for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
              if ((Math.floor(wx + wy + idx) % 3) !== 0) {
                ctx.fillRect(wx, wy, 4, 6);
              }
            }
          }
          ctx.fillStyle = isNight || isTwilight ? "#090d1a" : "#0f172a";
        }
      });

      // Palm tree silhouettes along foreground
      [0.1, 0.29, 0.66, 0.87].forEach((px) => {
        const x = width * px;
        const topY = baseLine - 62;
        ctx.strokeStyle = "#020617";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, height);
        ctx.quadraticCurveTo(x + 8, baseLine, x, topY);
        ctx.stroke();
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, topY);
          ctx.quadraticCurveTo(x + Math.cos(ang) * 18, topY + Math.sin(ang) * 10 - 6, x + Math.cos(ang) * 30, topY + Math.sin(ang) * 18 + 8);
          ctx.stroke();
        }
      });

      // Dynamic rain / mist effect on weatherPhase === 2
      if (weatherPhase === 2) {
        ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
        ctx.lineWidth = 1;
        for (const d of weatherDrops) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 3, d.y + d.len);
          ctx.stroke();
          if (animate) {
            d.y += d.speed;
            d.x -= 1.2;
            if (d.y > height) {
              d.y = -20;
              d.x = Math.random() * width;
            }
          }
        }
      }

      ctx.fillStyle = "rgba(224, 242, 254, 0.78)";
      ctx.font = `600 11px "JetBrains Mono", monospace`;
      const clockLabel = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const phaseLabel = isNight ? "NOCHE" : isTwilight ? "ATARDECER" : "DÍA";
      const weatherLabel = weatherPhase === 2 ? "LLUVIA LIGERA" : weatherPhase === 1 ? "BRISA COSTERA" : "DESPEJADO";
      ctx.fillText(`LOS ÁNGELES · ${clockLabel} · ${phaseLabel} · ${weatherLabel}`, 20, height - 22);
    };

    const drawCodLobby = (animate: boolean) => {
      const bg = ctx.createRadialGradient(width * 0.5, height * 0.38, 40, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
      bg.addColorStop(0, "rgba(68, 45, 22, 0.42)");
      bg.addColorStop(0.55, "rgba(15, 23, 42, 0.72)");
      bg.addColorStop(1, "rgba(9, 9, 11, 0.94)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Tactical Matrix grid lines & embers
      drawGridFloor(gridOffset, 0.68, "rgba(245, 158, 11, 0.25)", "rgba(245, 158, 11, 0.14)", "rgba(120, 53, 15, 0.12)");
      for (const e of embers.slice(0, 45)) {
        ctx.fillStyle = "rgba(251, 191, 36, 0.65)";
        ctx.beginPath();
        ctx.arc(e.x, e.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        if (animate) {
          e.y -= e.vy * 0.7;
          e.x += e.vx;
          if (e.y < 0) e.y = height;
        }
      }

      // Tactical Lobby Squad Plates: Minotauro · Artery · Ghost · Charly
      const slotW = Math.min(180, (width - 64) / 4);
      const startX = (width - slotW * 4 - 36) / 2;
      COD_SQUAD_CALLOUTS.forEach((op, idx) => {
        const sx = startX + idx * (slotW + 12);
        const sy = height * 0.73;
        ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
        ctx.fillStyle = "rgba(9, 9, 11, 0.68)";
        ctx.fillRect(sx, sy, slotW, 38);
        ctx.strokeRect(sx, sy, slotW, 38);
        ctx.fillStyle = "rgba(253, 230, 138, 0.9)";
        ctx.font = `700 11px "JetBrains Mono", monospace`;
        ctx.fillText(`0${idx + 1} · ${op}`, sx + 10, sy + 23);
      });
    };

    const drawUniverse = (animate: boolean) => {
      ctx.fillStyle = animate ? "rgba(3, 4, 18, 0.3)" : "rgb(3, 4, 18)";
      ctx.fillRect(0, 0, width, height);

      // Nebula clouds
      const neb1 = ctx.createRadialGradient(width * 0.28, height * 0.32, 20, width * 0.28, height * 0.32, width * 0.45);
      neb1.addColorStop(0, "rgba(139, 92, 246, 0.24)");
      neb1.addColorStop(0.5, "rgba(59, 130, 246, 0.1)");
      neb1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, width, height);

      const neb2 = ctx.createRadialGradient(width * 0.76, height * 0.62, 20, width * 0.76, height * 0.62, width * 0.42);
      neb2.addColorStop(0, "rgba(236, 72, 153, 0.18)");
      neb2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, width, height);

      // Starfield
      for (const s of stars) {
        ctx.fillStyle = `rgba(241, 245, 249, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        if (animate) {
          s.x -= 0.15 * s.z;
          if (s.x < 0) s.x = width;
        }
      }

      // Shooting stars rain
      for (const st of shootingStars) {
        const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.len, st.y - st.len * 0.48);
        grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        grad.addColorStop(0.35, "rgba(125, 211, 252, 0.75)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x - st.len, st.y - st.len * 0.48);
        ctx.stroke();

        if (animate) {
          st.x += st.vx;
          st.y += st.vy;
          if (st.x > width + 140 || st.y > height + 100) {
            st.x = Math.random() * width * 0.65 - 100;
            st.y = Math.random() * height * 0.38;
          }
        }
      }
    };

    const drawUnderwater = (animate: boolean) => {
      const sea = ctx.createLinearGradient(0, 0, 0, height);
      sea.addColorStop(0, "#083344");
      sea.addColorStop(0.5, "#042f2e");
      sea.addColorStop(1, "#020617");
      ctx.fillStyle = sea;
      ctx.fillRect(0, 0, width, height);

      // Sunbeams / caustic light shafts from ocean surface
      for (let r = 0; r < 6; r++) {
        const rx = width * (0.1 + r * 0.16) + Math.sin(tick * 0.018 + r) * 24;
        const rayGrad = ctx.createLinearGradient(rx, 0, rx + 70, height * 0.85);
        rayGrad.addColorStop(0, "rgba(103, 232, 249, 0.2)");
        rayGrad.addColorStop(1, "rgba(6, 182, 212, 0)");
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(rx - 28, 0);
        ctx.lineTo(rx + 42, 0);
        ctx.lineTo(rx + 140, height * 0.85);
        ctx.lineTo(rx + 12, height * 0.85);
        ctx.closePath();
        ctx.fill();
      }

      // Sandy seabed + Sunken Shipwreck silhouette
      const floorY = height * 0.83;
      ctx.fillStyle = "#03151d";
      ctx.beginPath();
      ctx.moveTo(0, floorY + 20);
      ctx.quadraticCurveTo(width * 0.3, floorY - 12, width * 0.6, floorY + 14);
      ctx.quadraticCurveTo(width * 0.85, floorY + 28, width, floorY);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Sunken Ship Hull tilted realistically on seafloor
      ctx.save();
      ctx.translate(width * 0.56, floorY - 10);
      ctx.rotate(-0.14);
      ctx.fillStyle = "rgba(8, 22, 33, 0.92)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-165, -24);
      ctx.lineTo(145, -36);
      ctx.lineTo(185, -56);
      ctx.lineTo(125, 22);
      ctx.lineTo(-135, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Masts & rigging
      ctx.beginPath();
      ctx.moveTo(-55, -28);
      ctx.lineTo(-52, -142);
      ctx.moveTo(45, -32);
      ctx.lineTo(48, -118);
      ctx.moveTo(-90, -108);
      ctx.lineTo(-15, -108);
      ctx.moveTo(15, -88);
      ctx.lineTo(80, -88);
      ctx.stroke();
      // Portholes with subtle cyan shimmer
      for (let p = -95; p <= 85; p += 42) {
        ctx.fillStyle = "rgba(103, 232, 249, 0.25)";
        ctx.beginPath();
        ctx.arc(p, -6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Rising ocean bubbles
      for (const b of bubbles) {
        ctx.strokeStyle = "rgba(165, 243, 252, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x + Math.sin(tick * 0.04 + b.wobble) * 5, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        if (animate) {
          b.y -= b.vy;
          if (b.y < -15) {
            b.y = height + 10;
            b.x = Math.random() * width;
          }
        }
      }
    };

    const drawDimension3D = (animate: boolean) => {
      ctx.fillStyle = "rgb(2, 12, 6)";
      ctx.fillRect(0, 0, width, height);

      drawGridFloor(gridOffset, 0.52, "rgba(34, 197, 94, 0.45)", "rgba(34, 197, 94, 0.2)", "rgba(21, 128, 61, 0.12)");

      // Perspective ceiling green neon grid
      ctx.save();
      ctx.strokeStyle = "rgba(34, 197, 94, 0.22)";
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath();
        ctx.moveTo(width * 0.5 + i * 16, height * 0.52);
        ctx.lineTo(width * 0.5 + i * (width / 10), 0);
        ctx.stroke();
      }
      ctx.restore();

      // Floating 3D neon green cubes
      const cx = width * 0.5;
      const cy = height * 0.48;
      for (const cube of cubes) {
        const px = cx + (cube.x * 320) / cube.z;
        const py = cy + (cube.y * 320) / cube.z;
        const s = (cube.size * 340) / cube.z;
        const depthShift = s * 0.36;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.sin(cube.rot) * 0.16);
        ctx.strokeStyle = "rgba(74, 222, 128, 0.85)";
        ctx.fillStyle = "rgba(22, 163, 74, 0.14)";
        ctx.lineWidth = 1.4;

        // Back face
        ctx.strokeRect(-s / 2 + depthShift, -s / 2 - depthShift, s, s);
        // Front face
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        // Connecting 3D vertices
        ctx.beginPath();
        ctx.moveTo(-s / 2, -s / 2);
        ctx.lineTo(-s / 2 + depthShift, -s / 2 - depthShift);
        ctx.moveTo(s / 2, -s / 2);
        ctx.lineTo(s / 2 + depthShift, -s / 2 - depthShift);
        ctx.moveTo(-s / 2, s / 2);
        ctx.lineTo(-s / 2 + depthShift, s / 2 - depthShift);
        ctx.moveTo(s / 2, s / 2);
        ctx.lineTo(s / 2 + depthShift, s / 2 - depthShift);
        ctx.stroke();
        ctx.restore();

        if (animate) {
          cube.rot += 0.015;
          cube.z -= 1.1;
          if (cube.z < 90) cube.z = 560;
        }
      }
    };

    const drawStudioDigital = (animate: boolean) => {
      ctx.fillStyle = "rgb(2, 8, 22)";
      ctx.fillRect(0, 0, width, height);

      drawGridFloor(gridOffset, 0.68, "rgba(103, 232, 249, 0.35)", "rgba(165, 243, 252, 0.18)", "rgba(56, 189, 248, 0.1)");

      const cx = width * 0.5;
      const cy = height * 0.44;
      const r = Math.min(width, height) * 0.22;

      ctx.save();
      ctx.translate(cx, cy);

      // Diamond-neon orbital internet-style ring
      ctx.save();
      ctx.rotate(-0.32 + Math.sin(tick * 0.02) * 0.06);
      ctx.strokeStyle = "#67e8f9";
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 24;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.42, r * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner diamond-neon sphere glow
      const halo = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      halo.addColorStop(0, "rgba(224, 242, 254, 0.25)");
      halo.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Large "S D" letters + centered "studio digital" in diamond neon
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#e0f2fe";
      ctx.shadowColor = "#67e8f9";
      ctx.shadowBlur = 22;
      ctx.font = `900 ${Math.round(r * 0.92)}px "Outfit", sans-serif`;
      ctx.fillText("S D", 0, -10);

      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#a5f3fc";
      ctx.font = `800 ${Math.max(14, Math.round(r * 0.19))}px "JetBrains Mono", monospace`;
      ctx.fillText("STUDIO DIGITAL", 0, r * 0.42);
      ctx.restore();

      // Diamond sparkle particles
      for (const s of stars.slice(0, 40)) {
        ctx.fillStyle = `rgba(207, 250, 254, ${s.alpha})`;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-2, -2, 4, 4);
        ctx.restore();
        if (animate) {
          s.y -= 0.45;
          if (s.y < 0) s.y = height;
        }
      }
    };

    const drawAuroraNight = (animate: boolean) => {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, "#020617");
      sky.addColorStop(0.55, "#041628");
      sky.addColorStop(1, "#090d1f");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Moving stellar constellations
      for (const s of stars) {
        const angle = tick * 0.0012 * s.z;
        const dx = s.x - width * 0.5;
        const dy = s.y - height * 0.45;
        const rx = width * 0.5 + dx * Math.cos(angle) - dy * Math.sin(angle);
        const ry = height * 0.45 + dx * Math.sin(angle) + dy * Math.cos(angle);
        ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(rx, ry, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flowing Aurora Borealis ribbons
      const bands = [
        { baseY: height * 0.28, color: "rgba(52, 211, 153, 0.24)", freq: 0.006, amp: 48, phase: 0 },
        { baseY: height * 0.35, color: "rgba(34, 211, 238, 0.22)", freq: 0.008, amp: 40, phase: 2.1 },
        { baseY: height * 0.24, color: "rgba(167, 139, 250, 0.18)", freq: 0.005, amp: 54, phase: 4.2 },
      ];
      bands.forEach((b) => {
        const grad = ctx.createLinearGradient(0, b.baseY - 90, 0, b.baseY + 110);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(0.5, b.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, b.baseY + 110);
        for (let x = 0; x <= width; x += 24) {
          const y = b.baseY + Math.sin(x * b.freq + tick * 0.025 + b.phase) * b.amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, b.baseY + 110);
        ctx.closePath();
        ctx.fill();
      });

      if (animate) tick += 0.5;
    };

    const renderFrame = (animate: boolean) => {
      if (animate) {
        tick += 1;
        gridOffset = (gridOffset + 0.025) % 1;
      }

      switch (themeId) {
        case "inferno":
          drawInferno(animate);
          break;
        case "los_angeles":
          drawLosAngeles(animate);
          break;
        case "cod_lobby":
          drawCodLobby(animate);
          break;
        case "universe":
          drawUniverse(animate);
          break;
        case "underwater":
          drawUnderwater(animate);
          break;
        case "dimension_3d":
          drawDimension3D(animate);
          break;
        case "studio_digital":
          drawStudioDigital(animate);
          break;
        case "aurora_night":
          drawAuroraNight(animate);
          break;
        default:
          drawClassic(animate);
          break;
      }

      if (animate) {
        rafId = window.requestAnimationFrame(() => renderFrame(true));
      }
    };

    renderFrame(!prefersReducedMotion);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [enabled, themeId]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 w-full h-full pointer-events-none overflow-hidden ${
        enabled ? "bg-slate-950" : "bg-transparent"
      }`}
    >
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className={`absolute inset-0 w-full h-full object-cover object-top pointer-events-none select-none ${
          enabled ? "opacity-65" : "opacity-25"
        }`}
      >
        <source src="/assets/aistudio/ambient_bg.webm" type="video/webm" />
        <source src="/assets/aistudio/ambient_bg.mp4" type="video/mp4" />
      </video>
      {enabled && themeId === "cod_lobby" && (
        <div className="absolute inset-0 z-[5] flex items-center justify-center opacity-35">
          <img
            src="/assets/aistudio/Meta_AI_939738989_2976308032737782_7670932685189296309_n_20261216_165945_1b6b6db2.webp"
            alt=""
            className="w-full h-full object-cover object-top"
          />
          <img
            src="/assets/aistudio/cod_avatar_anim.webp"
            alt=""
            className="hidden sm:block absolute right-6 bottom-12 h-64 w-auto object-contain opacity-75 rounded-2xl"
          />
        </div>
      )}
      {enabled && (
        <canvas
          ref={canvasRef}
          className="relative z-10 w-full h-full block opacity-85 mix-blend-screen"
        />
      )}
    </div>
  );
}
