// Retrospectiva de Natal: monta a sequência de cenas a partir das memórias e calcula onde cada
// enfeite fica na árvore. Sem imports para rodar direto nos testes do Node.

export interface FotoNatal {
  url: string; // foto inteira (polaroide principal)
  mini: string; // miniatura (fundo desfocado e polaroides menores)
}

export interface MemoriaNatal {
  id: string;
  titulo: string;
  frase: string | null;
  data: string; // AAAA-MM-DD
  lugar: string | null;
  temaNome: string;
  temaIcone: string;
  fotos: FotoNatal[];
}

export interface NumerosNatal {
  dias: number | null; // dias de namoro, quando a data existe
  memorias: number;
  fotos: number;
  lugares: number;
}

export interface Destaque {
  icone: string;
  rotulo: string;
  valor: string;
}

export type Cena =
  | { tipo: "abertura" }
  | { tipo: "numeros" }
  | { tipo: "capitulo"; mes: string; quantidade: number }
  | { tipo: "memoria"; memoria: MemoriaNatal; enfeite: number }
  | { tipo: "destaques"; itens: Destaque[] }
  | { tipo: "final" };

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function nomeDoMes(iso: string): string {
  const [a, m] = iso.slice(0, 7).split("-").map(Number);
  return `${MESES[m - 1]} de ${a}`;
}

function contarMaior(valores: string[]): [string, number] | null {
  const conta = new Map<string, number>();
  for (const v of valores) conta.set(v, (conta.get(v) ?? 0) + 1);
  let melhor: [string, number] | null = null;
  for (const par of conta) if (!melhor || par[1] > melhor[1]) melhor = par;
  return melhor;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// Curiosidades do casal: a primeira memória, o mês mais cheio, o tema mais vivido e o lugar que mais voltaram
export function destaquesDe(memorias: MemoriaNatal[]): Destaque[] {
  if (memorias.length < 2) return [];
  const itens: Destaque[] = [];
  const primeira = memorias[0];
  itens.push({ icone: "✨", rotulo: "A primeira de todas", valor: primeira.titulo });

  const mes = contarMaior(memorias.map((m) => m.data.slice(0, 7)));
  if (mes && mes[1] > 1) itens.push({ icone: "📅", rotulo: `O mês mais cheio (${plural(mes[1], "memória", "memórias")})`, valor: nomeDoMes(mes[0]) });

  const tema = contarMaior(memorias.map((m) => `${m.temaIcone} ${m.temaNome}`.trim()));
  if (tema && tema[1] > 1) itens.push({ icone: "🎁", rotulo: `O que mais fizeram (${plural(tema[1], "vez", "vezes")})`, valor: tema[0] });

  const lugar = contarMaior(memorias.flatMap((m) => (m.lugar ? [m.lugar] : [])));
  if (lugar && lugar[1] > 1) itens.push({ icone: "📍", rotulo: `Onde mais voltaram (${plural(lugar[1], "vez", "vezes")})`, valor: lugar[0] });

  return itens;
}

// Ordem das cenas: abertura, números, memórias da mais antiga para a mais nova (com um capítulo a cada mês), destaques e final
export function montarCenas(memoriasDesordenadas: MemoriaNatal[]): Cena[] {
  const memorias = [...memoriasDesordenadas].sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
  const cenas: Cena[] = [{ tipo: "abertura" }, { tipo: "numeros" }];
  const meses = new Set(memorias.map((m) => m.data.slice(0, 7)));
  const comCapitulos = meses.size > 1;
  let mesAtual = "";
  memorias.forEach((memoria, enfeite) => {
    const mes = memoria.data.slice(0, 7);
    if (comCapitulos && mes !== mesAtual) {
      mesAtual = mes;
      cenas.push({ tipo: "capitulo", mes: nomeDoMes(mes), quantidade: memorias.filter((m) => m.data.startsWith(mes)).length });
    }
    cenas.push({ tipo: "memoria", memoria, enfeite });
  });
  const destaques = destaquesDe(memorias);
  if (destaques.length) cenas.push({ tipo: "destaques", itens: destaques });
  cenas.push({ tipo: "final" });
  return cenas;
}

// Quanto tempo cada cena fica na tela (ms). Abertura e final esperam o toque.
export function duracaoDaCena(cena: Cena): number | null {
  switch (cena.tipo) {
    case "abertura":
    case "final":
      return null;
    case "numeros":
      return 6500;
    case "capitulo":
      return 2800;
    case "destaques":
      return 4000 + cena.itens.length * 1200;
    case "memoria": {
      // Cada foto passa uns 2,8 s na frente da pilha
      const fotos = Math.min(cena.memoria.fotos.length, 4);
      const texto = (cena.memoria.frase?.length ?? 0) > 80 ? 1500 : 0;
      return Math.max(6500, 2800 * fotos + 1800) + texto;
    }
  }
}

// Árvore num quadro de 200 x 260: copa em triângulo com a ponta em (100, 30) e a base de 20 a 180 em y = 220.
export const ARVORE = { topoX: 100, topoY: 30, baseY: 220, meiaBase: 80 };

export function dentroDaCopa(x: number, y: number): boolean {
  const { topoX, topoY, baseY, meiaBase } = ARVORE;
  if (y < topoY || y > baseY) return false;
  const meia = ((y - topoY) / (baseY - topoY)) * meiaBase;
  return Math.abs(x - topoX) <= meia;
}

// Posições dos enfeites espalhadas pela copa sem sorteio (sempre as mesmas): fileiras de cima para baixo,
// com mais enfeites onde a árvore é mais larga. Cabe qualquer quantidade; com muitas, ficam menores.
export function posicoesEnfeites(n: number): { x: number; y: number; r: number }[] {
  if (n <= 0) return [];
  const { topoX, topoY, baseY, meiaBase } = ARVORE;
  const r = Math.max(2.6, Math.min(7, 30 / Math.sqrt(n)));
  const margem = r + 3;
  const yIni = topoY + 34;
  const yFim = baseY - margem;
  // Procura o número de fileiras em que a soma das vagas passa de n
  const vagas = (fileiras: number) => {
    const lista: number[] = [];
    for (let f = 0; f < fileiras; f++) {
      const y = fileiras === 1 ? (yIni + yFim) / 2 : yIni + ((yFim - yIni) * f) / (fileiras - 1);
      const meia = ((y - topoY) / (baseY - topoY)) * meiaBase - margem;
      lista.push(Math.max(1, Math.floor((2 * meia) / (r * 2.6)) + 1));
    }
    return lista;
  };
  // Começa com algumas fileiras (poucos enfeites ficam espalhados pela árvore, não numa fileira só)
  let fileiras = Math.min(5, Math.ceil(Math.sqrt(n)));
  while (vagas(fileiras).reduce((s, v) => s + v, 0) < n && fileiras < 60) fileiras++;
  const porFileira = vagas(fileiras);
  const total = porFileira.reduce((s, v) => s + v, 0);

  // Distribui n proporcionalmente às vagas de cada fileira
  const usar = porFileira.map((v) => Math.floor((v / total) * n));
  let falta = n - usar.reduce((s, v) => s + v, 0);
  for (let f = porFileira.length - 1; falta > 0; f = (f - 1 + porFileira.length) % porFileira.length) {
    if (usar[f] < porFileira[f]) {
      usar[f]++;
      falta--;
    }
  }

  const pontos: { x: number; y: number; r: number }[] = [];
  usar.forEach((qtd, f) => {
    if (!qtd) return;
    const y = fileiras === 1 ? (yIni + yFim) / 2 : yIni + ((yFim - yIni) * f) / (fileiras - 1);
    const meia = ((y - topoY) / (baseY - topoY)) * meiaBase - margem;
    const desvio = f % 2 ? 0.35 : -0.35; // fileiras alternadas, como enfeites pendurados à mão
    for (let i = 0; i < qtd; i++) {
      const t = qtd === 1 ? 0.5 + desvio * 0.3 : (i + 0.5 + desvio * 0.4) / qtd;
      pontos.push({ x: Math.round((topoX - meia + 2 * meia * t) * 10) / 10, y: Math.round(y * 10) / 10, r });
    }
  });
  // Ordem de acender: misturada (não de cima para baixo), mas sempre a mesma
  return pontos.map((p, i) => ({ p, k: (i * 7919) % pontos.length })).sort((a, b) => a.k - b.k).map((o) => o.p);
}
