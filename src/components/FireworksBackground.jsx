import React, { useEffect, useRef } from 'react';

const PALETTES = [
  ['#5AD0DF', '#A9E9F3', '#FFFFFF'],
  ['#7D7ED6', '#B9B4FF', '#FFFFFF'],
  ['#A81ACA', '#D58CFF', '#FFFFFF'],
  ['#5AD0DF', '#A81ACA', '#FFFFFF']
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Fuegos artificiales de fondo: canvas fijo detrás del contenido,
 * sin captura de clics, con límite de partículas, DPR acotado,
 * pausa automática en segundo plano y respeto a "reducir movimiento".
 */
export default function FireworksBackground({ intensity = 1, opacity = 0.75 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets = [];
    const sparks = [];
    const maxSparks = () => (width < 640 ? 240 : 480);
    let nextLaunch = performance.now() + 500;
    let last = performance.now();
    let rafId = 0;

    const launch = () => {
      rockets.push({
        x: rand(width * 0.1, width * 0.9),
        y: height + 8,
        px: 0,
        py: 0,
        vx: rand(-25, 25),
        vy: -rand(height * 0.85, height * 1.15),
        targetY: rand(height * 0.1, height * 0.42),
        palette: pick(PALETTES)
      });
    };

    const burst = (x, y, palette) => {
      if (sparks.length > maxSparks()) return;
      const count = Math.round((width < 640 ? 30 : 46) * intensity);
      const baseSpeed = rand(110, 190);
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2 + rand(-0.07, 0.07);
        const speed = baseSpeed * rand(0.55, 1.05);
        sparks.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          ttl: rand(1.1, 1.9),
          color: i % 5 === 0 ? palette[2] : pick([palette[0], palette[1]]),
          size: rand(1.1, 2.1)
        });
      }
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (now >= nextLaunch) {
        launch();
        if (Math.random() < 0.25) launch();
        nextLaunch = now + rand(1200, 2600) / intensity;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      // Cohetes ascendentes
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.px = r.x;
        r.py = r.y;
        r.vy += 240 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        ctx.strokeStyle = 'rgba(220, 240, 255, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r.px, r.py + 8);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();

        if (r.y <= r.targetY || r.vy >= -40) {
          burst(r.x, r.y, r.palette);
          rockets.splice(i, 1);
        }
      }

      // Chispas de la explosión
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.ttl) {
          sparks.splice(i, 1);
          continue;
        }
        s.px = s.x;
        s.py = s.y;
        const drag = 1 - 1.15 * dt;
        s.vx *= drag;
        s.vy = s.vy * drag + 62 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const t = 1 - s.life / s.ttl;
        ctx.globalAlpha = t * t;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.px - s.vx * 0.035, s.py - s.vy * 0.035);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (rafId) return;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print fixed inset-0 pointer-events-none"
      style={{ zIndex: 0, opacity, mixBlendMode: 'screen' }}
    />
  );
}
