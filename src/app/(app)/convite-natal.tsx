import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { hoje } from "@/lib/hoje";

// Época de Natal: de 1º de dezembro até o Dia de Reis (6 de janeiro)
export function epocaDeNatal(dia = hoje()) {
  const [, m, d] = dia.split("-").map(Number);
  return m === 12 || (m === 1 && d <= 6);
}

// Convite na Início para a retrospectiva de Natal
export function ConviteNatal() {
  if (!epocaDeNatal()) return null;
  return (
    <Link href="/natal" className="convite-natal">
      <span className="convite-natal-arvore" aria-hidden>🎄</span>
      <span className="convite-natal-texto">
        <small>Retrospectiva de Natal</small>
        <strong>Vamos enfeitar a árvore com as nossas memórias</strong>
      </span>
      <ArrowUpRight size={18} aria-hidden className="convite-natal-seta" />
    </Link>
  );
}
