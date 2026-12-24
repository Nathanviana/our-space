import "server-only";
import { BUCKET_FOTOS, db } from "@/lib/db";
import { caminhoMini } from "@/lib/dados/memorias";
import { resumoDoEspaco } from "@/lib/dados/resumo";
import { listarTemas } from "@/lib/dados/temas";
import type { MemoriaNatal, NumerosNatal } from "@/lib/natal";
import { dataLocal, tempoDesde } from "@/lib/tempo-juntos";
import { tituloDoPlano } from "@/lib/types";

const FOTOS_POR_MEMORIA = 4;
const VALIDADE_URL_S = 2 * 60 * 60; // a retrospectiva pode ficar aberta um bom tempo

interface Linha {
  id: string;
  frase: string | null;
  data: string;
  lugar_nome: string | null;
  planos: { titulo: string | null; link: string | null; previa_titulo: string | null; tema_id: string; lugar_nome: string | null } | null;
  fotos: { caminho: string; tirada_em: string | null; enviada_em: string }[];
}

// Todas as memórias do casal com até 4 fotos cada (foto inteira e miniatura), e os números do espaço
export async function retrospectivaDeNatal(): Promise<{ memorias: MemoriaNatal[]; numeros: NumerosNatal }> {
  const [temas, resumo, { data, error }] = await Promise.all([
    listarTemas(),
    resumoDoEspaco(),
    db()
      .from("memorias")
      .select("id, frase, data, lugar_nome, planos(titulo, link, previa_titulo, tema_id, lugar_nome), fotos(caminho, tirada_em, enviada_em)")
      .order("data", { ascending: true })
      .limit(500),
  ]);
  if (error) throw error;
  const linhas = (data ?? []) as unknown as Linha[];

  const escolhidas = new Map<string, string[]>();
  const caminhos: string[] = [];
  for (const l of linhas) {
    const fotos = [...(l.fotos ?? [])]
      .sort((a, b) => (a.tirada_em ?? a.enviada_em).localeCompare(b.tirada_em ?? b.enviada_em))
      .slice(0, FOTOS_POR_MEMORIA)
      .map((f) => f.caminho);
    escolhidas.set(l.id, fotos);
    for (const c of fotos) caminhos.push(c, caminhoMini(c));
  }

  const urls = new Map<string, string>();
  const lotes: Promise<void>[] = [];
  for (let i = 0; i < caminhos.length; i += 100) {
    lotes.push(
      db()
        .storage.from(BUCKET_FOTOS)
        .createSignedUrls(caminhos.slice(i, i + 100), VALIDADE_URL_S)
        .then(({ data: assinadas }) => {
          for (const a of assinadas ?? []) if (a.path && a.signedUrl) urls.set(a.path, a.signedUrl);
        }),
    );
  }
  await Promise.all(lotes);

  const memorias: MemoriaNatal[] = linhas.map((l) => {
    const tema = temas.find((t) => t.id === l.planos?.tema_id);
    return {
      id: l.id,
      titulo: l.planos ? tituloDoPlano(l.planos) : "Uma memória nossa",
      frase: l.frase,
      data: l.data.slice(0, 10),
      lugar: l.lugar_nome ?? l.planos?.lugar_nome ?? null,
      temaNome: tema?.nome ?? "",
      temaIcone: tema?.icone ?? "🎄",
      fotos: (escolhidas.get(l.id) ?? []).flatMap((c) => {
        const url = urls.get(c);
        return url ? [{ url, mini: urls.get(caminhoMini(c)) ?? url }] : [];
      }),
    };
  });

  return {
    memorias,
    numeros: {
      dias: resumo.dataNamoro ? tempoDesde(dataLocal(resumo.dataNamoro), new Date()).totalDias : null,
      memorias: resumo.memorias,
      fotos: resumo.fotos,
      lugares: resumo.lugares,
    },
  };
}
