"use client";

import { useEffect, useRef } from "react";

interface Floco {
  x: number;
  y: number;
  r: number;
  vy: number;
  fase: number;
  balanco: number;
  alfa: number;
}

// Neve caindo atrás de tudo. Com "reduzir movimento", os flocos ficam parados.
export function Neve({ parada }: { parada: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let largura = 0;
    let altura = 0;
    let flocos: Floco[] = [];
    let quadro = 0;
    let anterior = performance.now();

    const novo = (y?: number): Floco => {
      const r = 0.8 + Math.random() * Math.random() * 3.2;
      return { x: Math.random() * largura, y: y ?? Math.random() * altura, r, vy: 12 + r * 14, fase: Math.random() * Math.PI * 2, balanco: 0.4 + Math.random(), alfa: 0.35 + Math.random() * 0.55 };
    };

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largura = canvas.clientWidth;
      altura = canvas.clientHeight;
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const quantos = Math.round(Math.min(160, (largura * altura) / 9000));
      flocos = Array.from({ length: quantos }, () => novo());
    };

    const desenhar = () => {
      ctx.clearRect(0, 0, largura, altura);
      ctx.fillStyle = "#fff";
      for (const f of flocos) {
        ctx.globalAlpha = f.alfa;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const passo = (t: number) => {
      const dt = Math.min(0.05, (t - anterior) / 1000);
      anterior = t;
      for (const f of flocos) {
        f.fase += dt * f.balanco;
        f.y += f.vy * dt;
        f.x += Math.sin(f.fase) * 14 * dt + 4 * dt;
        if (f.y - f.r > altura) Object.assign(f, novo(-f.r * 2));
        if (f.x > largura + 5) f.x = -5;
      }
      desenhar();
      quadro = requestAnimationFrame(passo);
    };

    const aoMudarVisibilidade = () => {
      cancelAnimationFrame(quadro);
      if (!document.hidden && !parada) {
        anterior = performance.now();
        quadro = requestAnimationFrame(passo);
      }
    };

    medir();
    desenhar();
    if (!parada) quadro = requestAnimationFrame(passo);
    const aoRedimensionar = () => {
      medir();
      desenhar();
    };
    window.addEventListener("resize", aoRedimensionar);
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", aoRedimensionar);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, [parada]);

  return <canvas ref={ref} className="natal-neve" aria-hidden />;
}
