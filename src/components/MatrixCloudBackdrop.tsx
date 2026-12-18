import { useEffect, useRef } from "react";

interface MatrixCloudBackdropProps {
  enabled: boolean;
}

export function MatrixCloudBackdrop({ enabled }: MatrixCloudBackdropProps) {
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

    const fontSize = 15;
    let columns = Math.max(12, Math.floor(width / 22));
    let drops: number[] = Array.from({ length: columns }, () => Math.random() * -40);
    let stars: Array<{ x: number; y: number; speed: number; size: number; alpha: number }> =
      Array.from({ length: 34 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 1.4 + Math.random() * 2.4,
        size: 10 + Math.random() * 7,
        alpha: 0.45 + Math.random() * 0.55,
      }));

    const chars = "01アイウエオカキクケコサシスセソIA★CLOUDNET";
    let gridOffset = 0;
    let rafId = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      columns = Math.max(12, Math.floor(width / 22));
      drops = Array.from({ length: columns }, (_, i) => drops[i] ?? Math.random() * -30);
      stars = stars.map((s) => ({
        ...s,
        x: Math.random() * width,
        y: Math.random() * height,
      }));
    };

    window.addEventListener("resize", handleResize);

    const drawFloorPlatform = (offset: number) => {
      const horizonY = height * 0.62;
      const centerX = width * 0.5;

      // Sky-blue neon horizon glow
      const horizonGrad = ctx.createLinearGradient(0, horizonY - 60, 0, height);
      horizonGrad.addColorStop(0, "rgba(14, 165, 233, 0.0)");
      horizonGrad.addColorStop(0.18, "rgba(56, 189, 248, 0.22)");
      horizonGrad.addColorStop(0.55, "rgba(14, 165, 233, 0.14)");
      horizonGrad.addColorStop(1, "rgba(2, 6, 23, 0.96)");
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, horizonY - 60, width, height - horizonY + 60);

      // Perspective cloud-server network radial lines
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.34)";
      ctx.lineWidth = 1;

      const rays = 18;
      for (let i = -rays; i <= rays; i++) {
        const bottomX = centerX + i * (width / 10);
        ctx.beginPath();
        ctx.moveTo(centerX + i * 16, horizonY);
        ctx.lineTo(bottomX, height);
        ctx.stroke();
      }

      // Moving horizontal perspective depth lines
      const rows = 14;
      for (let r = 0; r < rows; r++) {
        const t = ((r + offset) % rows) / rows;
        const y = horizonY + Math.pow(t, 1.9) * (height - horizonY);
        ctx.strokeStyle = `rgba(125, 211, 252, ${0.12 + t * 0.42})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Cloud server rack node beacons along the horizon platform
      const nodeCount = 7;
      for (let n = 0; n < nodeCount; n++) {
        const nx = (width / (nodeCount + 1)) * (n + 1);
        const ny = horizonY + 6;
        ctx.fillStyle = "rgba(125, 211, 252, 0.85)";
        ctx.fillRect(nx - 14, ny - 4, 28, 8);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.95)";
        ctx.strokeRect(nx - 18, ny - 8, 36, 16);
      }

      // Bright horizon beam
      ctx.strokeStyle = "rgba(125, 211, 252, 0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (animate: boolean) => {
      ctx.fillStyle = animate ? "rgba(2, 6, 23, 0.24)" : "rgb(2, 6, 23)";
      ctx.fillRect(0, 0, width, height);

      // Matrix columns in bright sky-blue neon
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
          if (y > height * 0.72 && Math.random() > 0.97) {
            drops[i] = 0;
          }
          drops[i] += 0.55;
        }
      }

      // Falling ★ star rain
      for (const star of stars) {
        ctx.save();
        ctx.font = `700 ${star.size}px sans-serif`;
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

      if (animate) {
        gridOffset = (gridOffset + 0.025) % 1;
      }
      drawFloorPlatform(gridOffset);

      if (animate) {
        rafId = window.requestAnimationFrame(() => renderFrame(true));
      }
    };

    renderFrame(!prefersReducedMotion);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 w-full h-full pointer-events-none"
    />
  );
}
