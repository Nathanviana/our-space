"use client";

import { useMemo } from "react";
import { ARVORE, posicoesEnfeites } from "@/lib/natal";

const CORES = ["vermelho", "dourado", "azul", "lilas", "prata"];

// Fios de luz atravessando a copa, de cima para baixo: altura e quantidade de lâmpadas
const FIOS = [
  { y: 78, luzes: 5 },
  { y: 128, luzes: 7 },
  { y: 180, luzes: 9 },
];

const meiaLargura = (y: number) => ((y - ARVORE.topoY) / (ARVORE.baseY - ARVORE.topoY)) * ARVORE.meiaBase;

function estrela(cx: number, cy: number, fora: number, dentro: number) {
  const pontos: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? dentro : fora;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pontos.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pontos.join(" ");
}

// Camada da copa com a borda de baixo ondulada
function camada(topoY: number, baseY: number, meia: number) {
  const ondas = 5;
  const passo = (meia * 2) / ondas;
  let d = `M100 ${topoY} L${100 + meia} ${baseY}`;
  for (let i = 0; i < ondas; i++) {
    const x1 = 100 + meia - passo * i;
    d += ` Q${(x1 - passo / 2).toFixed(1)} ${baseY + 9} ${(x1 - passo).toFixed(1)} ${baseY}`;
  }
  return `${d} Z`;
}

export function Arvore({ total, acesos, luzes, estrelaAcesa }: { total: number; acesos: number; luzes: boolean; estrelaAcesa: boolean }) {
  const enfeites = useMemo(() => posicoesEnfeites(total), [total]);
  const fios = useMemo(
    () =>
      FIOS.map(({ y, luzes: n }) => {
        const meia = meiaLargura(y) - 4;
        const pontos = Array.from({ length: n }, (_, i) => {
          const t = (i + 0.5) / n;
          return { x: 100 - meia + 2 * meia * t, y: y + Math.sin(Math.PI * t) * 9 };
        });
        return { d: `M${100 - meia} ${y} Q100 ${y + 18} ${100 + meia} ${y}`, pontos };
      }),
    [],
  );

  return (
    <svg viewBox="0 0 200 262" className={`arvore ${luzes ? "com-luzes" : ""} ${estrelaAcesa ? "estrela-acesa" : ""}`} role="img" aria-label={`Árvore com ${acesos} de ${total} enfeites`}>
      <defs>
        <linearGradient id="natal-copa" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f9b6b" />
          <stop offset="1" stopColor="#1d5a3c" />
        </linearGradient>
        <linearGradient id="natal-copa-escura" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f855a" />
          <stop offset="1" stopColor="#143f2b" />
        </linearGradient>
        <radialGradient id="natal-brilho-estrela">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f4c76b" stopOpacity="0" />
        </radialGradient>
        {CORES.map((c) => (
          <radialGradient key={c} id={`natal-bola-${c}`} cx="0.35" cy="0.32" r="0.75">
            <stop offset="0" className={`bola-luz ${c}`} />
            <stop offset="1" className={`bola-cor ${c}`} />
          </radialGradient>
        ))}
      </defs>

      <rect x="89" y="214" width="22" height="34" rx="4" fill="#6b4226" />
      <path d={camada(70, 222, 84)} fill="url(#natal-copa-escura)" />
      <path d={camada(40, 166, 62)} fill="url(#natal-copa)" />
      <path d={camada(30, 112, 40)} fill="url(#natal-copa)" />

      {fios.map((f, i) => (
        <g key={i} className="fio">
          <path d={f.d} fill="none" stroke="rgba(255, 236, 190, 0.35)" strokeWidth="0.8" />
          {f.pontos.map((p, j) => (
            <circle key={j} cx={p.x} cy={p.y} r="1.9" className="lampada" style={{ animationDelay: `${((i * 3 + j) % 7) * 0.37}s` }} />
          ))}
        </g>
      ))}

      {enfeites.map((p, i) =>
        i < acesos ? (
          <g key={i} className={`enfeite ${i === acesos - 1 ? "novo" : ""}`}>
            <rect x={p.x - p.r * 0.32} y={p.y - p.r - p.r * 0.35} width={p.r * 0.64} height={p.r * 0.4} rx="0.6" fill="#d8c48f" />
            <circle cx={p.x} cy={p.y} r={p.r} fill={`url(#natal-bola-${CORES[i % CORES.length]})`} />
            <circle cx={p.x - p.r * 0.35} cy={p.y - p.r * 0.35} r={p.r * 0.22} fill="rgba(255,255,255,0.75)" />
          </g>
        ) : null,
      )}

      <circle cx="100" cy="24" r="30" fill="url(#natal-brilho-estrela)" className="brilho-estrela" />
      <polygon points={estrela(100, 24, 13, 5.5)} className="estrela" />
    </svg>
  );
}
