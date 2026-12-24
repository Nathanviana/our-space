import { test } from "node:test";
import assert from "node:assert/strict";
import { dentroDaCopa, destaquesDe, duracaoDaCena, montarCenas, nomeDoMes, posicoesEnfeites } from "../src/lib/natal.ts";

const memoria = (id, data, extra = {}) => ({
  id,
  titulo: `Memória ${id}`,
  frase: null,
  data,
  lugar: null,
  temaNome: "Lugares",
  temaIcone: "📍",
  fotos: [],
  ...extra,
});

test("nomeDoMes: mês por extenso com o ano", () => {
  assert.equal(nomeDoMes("2026-03-15"), "março de 2026");
  assert.equal(nomeDoMes("2025-12-01"), "dezembro de 2025");
});

test("montarCenas: memórias da mais antiga para a mais nova, com capítulo a cada mês", () => {
  const cenas = montarCenas([memoria("c", "2026-05-02"), memoria("a", "2026-03-10"), memoria("b", "2026-03-20")]);
  assert.deepEqual(
    cenas.map((c) => (c.tipo === "memoria" ? c.memoria.id : c.tipo === "capitulo" ? `cap:${c.mes}:${c.quantidade}` : c.tipo)),
    ["abertura", "numeros", "cap:março de 2026:2", "a", "b", "cap:maio de 2026:1", "c", "destaques", "final"],
  );
  // Cada memória acende um enfeite diferente, na ordem
  assert.deepEqual(cenas.filter((c) => c.tipo === "memoria").map((c) => c.enfeite), [0, 1, 2]);
});

test("montarCenas: sem capítulos quando é tudo do mesmo mês, e sem memórias só abertura, números e final", () => {
  const umMes = montarCenas([memoria("a", "2026-12-01"), memoria("b", "2026-12-05")]);
  assert.equal(umMes.filter((c) => c.tipo === "capitulo").length, 0);
  assert.deepEqual(montarCenas([]).map((c) => c.tipo), ["abertura", "numeros", "final"]);
});

test("destaquesDe: primeira memória, mês mais cheio, tema e lugar que mais repetiram", () => {
  const d = destaquesDe([
    memoria("a", "2026-01-05", { lugar: "Praia" }),
    memoria("b", "2026-02-01", { lugar: "Praia", temaNome: "Filmes", temaIcone: "🎬" }),
    memoria("c", "2026-02-10", { lugar: "Cinema" }),
  ]);
  assert.deepEqual(d.map((x) => x.valor), ["Memória a", "fevereiro de 2026", "📍 Lugares", "Praia"]);
  assert.match(d[1].rotulo, /2 memórias/);
  assert.deepEqual(destaquesDe([memoria("a", "2026-01-05")]), []);
});

test("duracaoDaCena: abertura e final esperam o toque; memória com mais fotos fica mais tempo", () => {
  assert.equal(duracaoDaCena({ tipo: "abertura" }), null);
  assert.equal(duracaoDaCena({ tipo: "final" }), null);
  const uma = duracaoDaCena({ tipo: "memoria", enfeite: 0, memoria: memoria("a", "2026-01-01", { fotos: [{}] }) });
  const tres = duracaoDaCena({ tipo: "memoria", enfeite: 0, memoria: memoria("a", "2026-01-01", { fotos: [{}, {}, {}] }) });
  assert.ok(tres > uma);
});

test("posicoesEnfeites: a quantidade pedida, todos dentro da copa e sem repetir lugar", () => {
  for (const n of [1, 2, 5, 12, 37, 100, 250]) {
    const p = posicoesEnfeites(n);
    assert.equal(p.length, n, `n=${n}`);
    for (const { x, y } of p) assert.ok(dentroDaCopa(x, y), `n=${n}: (${x}, ${y}) fora da copa`);
    assert.equal(new Set(p.map(({ x, y }) => `${x},${y}`)).size, n, `n=${n}: posições repetidas`);
  }
  assert.deepEqual(posicoesEnfeites(0), []);
  // Sempre as mesmas posições para a mesma quantidade
  assert.deepEqual(posicoesEnfeites(20), posicoesEnfeites(20));
});
