import React, {useEffect, useRef} from 'react';

interface CelebrationCanvasProps {
  /** Adds extra golden sparkles when completed flawlessly in 1 round / 100% accuracy */
  isFlawless?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  kind: 'ribbon' | 'sparkle';
  opacity: number;
}

// Theme-harmonious palette designed for both Warm Kindle Paper and Soft Charcoal
const CONFETTI_COLORS = [
  '#2E7D67', // Deep Emerald
  '#5FA892', // Sage Mint
  '#D99B26', // Warm Gold
  '#F0B94B', // Bright Marigold
  '#C96A4B', // Terracotta Coral
  '#E08758', // Warm Amber
  '#3E967D', // Jade Green
];

const SPARKLE_COLORS = ['#F2C14E', '#E3A42B', '#67B99F', '#E88B5A'];

const TOTAL_DURATION_MS = 3200;
const FADE_START_MS = 2250;

export const CelebrationCanvas: React.FC<CelebrationCanvasProps> = ({
  isFlawless = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const width = parent?.clientWidth || canvas.clientWidth || 560;
      const height = parent?.clientHeight || canvas.clientHeight || 420;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return {width, height};
    };

    let {width, height} = syncSize();

    const particleCount = isFlawless ? 88 : 74;
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      const isSparkle = i % (isFlawless ? 3 : 4) === 0;
      // Dual celebratory burst origins from left-center and right-center
      const fromLeft = i % 2 === 0;
      const originX = width * (fromLeft ? 0.24 : 0.76) + (Math.random() - 0.5) * 44;
      const originY = Math.min(height * 0.36, 150) + (Math.random() - 0.5) * 28;

      const baseAngle = fromLeft
        ? -Math.PI * (0.22 + Math.random() * 0.46)
        : -Math.PI * (0.32 + Math.random() * 0.46);
      const speed = 2.6 + Math.random() * 4.8;

      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(baseAngle) * speed + (Math.random() - 0.5) * 1.4,
        vy: Math.sin(baseAngle) * speed - Math.random() * 1.8,
        width: isSparkle ? 5.5 + Math.random() * 4 : 6 + Math.random() * 5.5,
        height: isSparkle ? 5.5 + Math.random() * 4 : 3.5 + Math.random() * 3,
        color: isSparkle
          ? SPARKLE_COLORS[i % SPARKLE_COLORS.length]
          : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.14,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 0.08 + Math.random() * 0.12,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.003 + Math.random() * 0.003,
        swayAmp: 0.35 + Math.random() * 0.55,
        kind: isSparkle ? 'sparkle' : 'ribbon',
        opacity: 0.92 + Math.random() * 0.08,
      });
    }

    let rafId = 0;
    const startTime = performance.now();
    let prevTime = startTime;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && parent
        ? new ResizeObserver(() => {
            const next = syncSize();
            width = next.width;
            height = next.height;
          })
        : null;

    if (resizeObserver && parent) {
      resizeObserver.observe(parent);
    }

    const drawSparkleStar = (radius: number) => {
      const inner = radius * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.quadraticCurveTo(inner, -inner, radius, 0);
      ctx.quadraticCurveTo(inner, inner, 0, radius);
      ctx.quadraticCurveTo(-inner, inner, -radius, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -radius);
      ctx.closePath();
      ctx.fill();
    };

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed >= TOTAL_DURATION_MS) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      // Normalize physics step to 60fps
      const dt = Math.min((now - prevTime) / 16.667, 2.2);
      prevTime = now;

      const globalFade =
        elapsed > FADE_START_MS
          ? Math.max(0, 1 - (elapsed - FADE_START_MS) / (TOTAL_DURATION_MS - FADE_START_MS))
          : 1;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.vx *= Math.pow(0.984, dt);
        p.vy = p.vy * Math.pow(0.988, dt) + 0.115 * dt;
        const sway = Math.sin(elapsed * p.swaySpeed + p.swayPhase) * p.swayAmp;

        p.x += (p.vx + sway) * dt;
        p.y += p.vy * dt;
        p.rotation += p.rotationSpeed * dt;
        p.tilt += p.tiltSpeed * dt;

        const alpha = p.opacity * globalFade;
        if (alpha <= 0.01 || p.y > height + 24) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.kind === 'sparkle') {
          const pulse = 0.78 + 0.22 * Math.sin(p.tilt * 1.4);
          drawSparkleStar(p.width * pulse);
        } else {
          const flipScale = Math.max(0.22, Math.abs(Math.cos(p.tilt)));
          ctx.scale(1, flipScale);
          ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
    };
  }, [isFlawless]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
};
