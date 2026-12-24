import type { Metadata, Viewport } from "next";
import { exigirSessao } from "@/lib/auth";
import { retrospectivaDeNatal } from "@/lib/dados/natal";
import { Retrospectiva } from "./retrospectiva";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Nosso Natal · Nosso Espaço" };
export const viewport: Viewport = { themeColor: "#0b1626" };

// Retrospectiva de Natal: todas as memórias do casal, uma a uma, enfeitando a árvore
export default async function NatalPage() {
  const [sessao, { memorias, numeros }] = await Promise.all([exigirSessao(), retrospectivaDeNatal()]);
  return <Retrospectiva memorias={memorias} numeros={numeros} nome={sessao.nome.split(" ")[0]} />;
}
