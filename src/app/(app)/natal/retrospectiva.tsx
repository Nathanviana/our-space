"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useContagem, useReduzirMovimento } from "@/components/movimento";
import { duracaoDaCena, montarCenas, type Cena, type Destaque, type MemoriaNatal, type NumerosNatal } from "@/lib/natal";
import { formatarData } from "@/lib/types";
import { Arvore } from "./arvore";
import { Caixinha } from "./caixinha";
import { Neve } from "./neve";
import "./natal.css";

const SEGURAR_MS = 220;

// Retrospectiva de Natal: as memórias do casal em cenas que passam sozinhas, como stories,
// enquanto a árvore ganha um enfeite a cada memória. No fim, a estrela acende.
export function Retrospectiva({ memorias, numeros, nome }: { memorias: MemoriaNatal[]; numeros: NumerosNatal; nome: string }) {
  const router = useRouter();
  const reduzir = useReduzirMovimento();
  const cenas = useMemo(() => montarCenas(memorias), [memorias]);
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [segurando, setSegurando] = useState(false);
  const [som, setSom] = useState(false);
  const [rodada, setRodada] = useState(0); // muda ao "ver de novo" para reiniciar as animações
  const caixinha = useRef<Caixinha | null>(null);
  const toque = useRef<{ t: number; x: number; timer: ReturnType<typeof setTimeout> | null } | null>(null);

  const cena = cenas[indice];
  const totalEnfeites = memorias.length;
  const fase = cena.tipo === "abertura" ? "abertura" : cena.tipo === "final" ? "final" : "memorias";
  // Enfeites acesos: todas as memórias até a cena atual
  const acesos = useMemo(() => {
    if (cena.tipo === "final") return totalEnfeites;
    let n = 0;
    for (let i = 0; i <= indice; i++) if (cenas[i].tipo === "memoria") n++;
    return n;
  }, [cena.tipo, cenas, indice, totalEnfeites]);
  const duracao = duracaoDaCena(cena);
  const parado = pausado || segurando;

  const ir = useCallback((i: number) => setIndice(Math.max(0, Math.min(cenas.length - 1, i))), [cenas.length]);
  const avancar = useCallback(() => setIndice((i) => Math.min(cenas.length - 1, i + 1)), [cenas.length]);
  const voltar = useCallback(() => setIndice((i) => Math.max(1, i - 1)), []);

  function alternarSom(ligar?: boolean) {
    caixinha.current ??= new Caixinha();
    const novo = ligar ?? !som;
    if (novo) caixinha.current.tocar();
    else caixinha.current.parar();
    setSom(novo);
  }

  function comecar() {
    alternarSom(true);
    setPausado(false);
    ir(1);
  }

  function verDeNovo() {
    setRodada((r) => r + 1);
    setPausado(false);
    ir(1);
  }

  // Sem rolagem da página por trás e sem música depois de sair
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
      caixinha.current?.fechar();
    };
  }, []);

  // Pausa quando a aba vai para o fundo
  useEffect(() => {
    const ouvir = () => {
      if (document.hidden) {
        setPausado(true);
        if (caixinha.current?.tocando) caixinha.current.parar();
      } else if (som) caixinha.current?.tocar();
    };
    document.addEventListener("visibilitychange", ouvir);
    return () => document.removeEventListener("visibilitychange", ouvir);
  }, [som]);

  // Teclado: setas, espaço pausa, Esc sai
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        if (indice === 0) comecar();
        else avancar();
      } else if (e.key === "ArrowLeft") voltar();
      else if (e.key === " " && indice > 0) {
        e.preventDefault();
        setPausado((p) => !p);
      } else if (e.key === "Escape") router.push("/");
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice, avancar, voltar, router]);

  // Carrega antes as fotos das próximas cenas
  useEffect(() => {
    for (const c of cenas.slice(indice + 1, indice + 3)) {
      if (c.tipo !== "memoria") continue;
      c.memoria.fotos.forEach((f) => {
        const img = new Image();
        img.src = f.url;
      });
    }
  }, [cenas, indice]);

  // Toque: lado esquerdo volta, direito avança; segurar pausa (como stories)
  function aoApertar(e: React.PointerEvent) {
    if (fase !== "memorias" || (e.target as HTMLElement).closest("button, a")) return;
    const timer = setTimeout(() => setSegurando(true), SEGURAR_MS);
    toque.current = { t: Date.now(), x: e.clientX, timer };
  }
  function aoSoltar(e: React.PointerEvent) {
    const t = toque.current;
    toque.current = null;
    if (!t) return;
    if (t.timer) clearTimeout(t.timer);
    if (segurando || Date.now() - t.t >= SEGURAR_MS) {
      setSegurando(false);
      return;
    }
    const largura = (e.currentTarget as HTMLElement).clientWidth;
    if (t.x < largura * 0.3) voltar();
    else avancar();
  }
  function aoCancelar() {
    if (toque.current?.timer) clearTimeout(toque.current.timer);
    toque.current = null;
    setSegurando(false);
  }

  const fundo = cena.tipo === "memoria" ? cena.memoria.fotos[0]?.mini : undefined;
  const posicaoMemoria = cena.tipo === "memoria" ? cena.enfeite + 1 : null;

  return (
    <div className={`natal fase-${fase} ${reduzir ? "sem-movimento" : ""} ${segurando ? "segurando" : ""}`}>
      <div className="natal-ceu" aria-hidden />
      {fundo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`fundo-${indice}`} className="natal-fundo-foto" src={fundo} alt="" aria-hidden />
      )}
      <Neve parada={reduzir} />

      <header className="natal-topo">
        {fase !== "abertura" && (
          <div className="natal-progresso" aria-hidden>
            <span className="natal-progresso-total" style={{ width: `${(indice / (cenas.length - 1)) * 100}%` }} />
            {duracao && (
              <span
                key={`${indice}-${rodada}`}
                className="natal-progresso-cena"
                style={{
                  left: `${(indice / (cenas.length - 1)) * 100}%`,
                  width: `${100 / (cenas.length - 1)}%`,
                  animationDuration: `${duracao}ms`,
                  animationPlayState: parado ? "paused" : "running",
                }}
                onAnimationEnd={avancar}
              />
            )}
          </div>
        )}
        <div className="natal-acoes">
          <span className="natal-marca">
            {posicaoMemoria ? `Memória ${posicaoMemoria} de ${totalEnfeites}` : "Nosso Natal"}
          </span>
          <span className="natal-botoes">
            <button type="button" className="natal-botao" onClick={() => alternarSom()} aria-label={som ? "Desligar música" : "Ligar música"} aria-pressed={som}>
              {som ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            {fase === "memorias" && (
              <button type="button" className="natal-botao" onClick={() => setPausado((p) => !p)} aria-label={pausado ? "Continuar" : "Pausar"}>
                {pausado ? <Play size={18} /> : <Pause size={18} />}
              </button>
            )}
            <Link href="/" className="natal-botao" aria-label="Sair da retrospectiva">
              <X size={18} />
            </Link>
          </span>
        </div>
      </header>

      <div className="natal-palco" onPointerDown={aoApertar} onPointerUp={aoSoltar} onPointerCancel={aoCancelar} onPointerLeave={aoCancelar}>
        <div className="natal-arvore-lugar">
          <Arvore total={Math.max(totalEnfeites, 1)} acesos={acesos} luzes={fase !== "abertura"} estrelaAcesa={fase === "final"} />
        </div>

        <div className="natal-cena-lugar" aria-live="polite">
          <div key={`${indice}-${rodada}`} className={`natal-cena cena-${cena.tipo}`}>
            <ConteudoCena
              cena={cena}
              nome={nome}
              numeros={numeros}
              memorias={memorias}
              ativo={!parado}
              aoComecar={comecar}
              aoVerDeNovo={verDeNovo}
            />
          </div>
        </div>

        {fase === "memorias" && (
          <>
            <button type="button" className="natal-seta esquerda" onClick={voltar} aria-label="Cena anterior">
              <ChevronLeft size={22} />
            </button>
            <button type="button" className="natal-seta direita" onClick={avancar} aria-label="Próxima cena">
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>

      {pausado && fase === "memorias" && (
        <button type="button" className="natal-pausado" onClick={() => setPausado(false)}>
          <Play size={16} aria-hidden /> Pausado · toque para continuar
        </button>
      )}
    </div>
  );
}

function ConteudoCena({
  cena,
  nome,
  numeros,
  memorias,
  ativo,
  aoComecar,
  aoVerDeNovo,
}: {
  cena: Cena;
  nome: string;
  numeros: NumerosNatal;
  memorias: MemoriaNatal[];
  ativo: boolean;
  aoComecar: () => void;
  aoVerDeNovo: () => void;
}) {
  switch (cena.tipo) {
    case "abertura":
      return (
        <div className="abertura">
          <p className="natal-sobre">Retrospectiva de Natal</p>
          <h1 className="natal-titulo">
            Feliz Natal, <em>{nome}</em>
          </h1>
          <p className="natal-texto">
            {memorias.length
              ? `Cada memória que vivemos vai virar um enfeite na nossa árvore. São ${memorias.length} para pendurar.`
              : "A nossa árvore ainda está esperando os primeiros enfeites. Cada memória que registrarmos vira um."}
          </p>
          <button type="button" className="natal-comecar" onClick={aoComecar}>
            Acender a árvore <span aria-hidden>✨</span>
          </button>
          <p className="natal-dica">Com música · toque nas laterais para navegar, segure para pausar</p>
        </div>
      );
    case "numeros":
      return <Numeros numeros={numeros} />;
    case "capitulo":
      return (
        <div className="capitulo">
          <span className="capitulo-floco" aria-hidden>❄</span>
          <h2 className="natal-titulo">{cena.mes.replace(/ de (\d{4})$/, "")}</h2>
          <p className="capitulo-ano">{cena.mes.match(/\d{4}$/)?.[0]}</p>
          <p className="natal-texto">{cena.quantidade === 1 ? "1 memória" : `${cena.quantidade} memórias`}</p>
        </div>
      );
    case "memoria":
      return <CenaMemoria memoria={cena.memoria} ativo={ativo} />;
    case "destaques":
      return <Destaques itens={cena.itens} />;
    case "final":
      return <Final memorias={memorias} aoVerDeNovo={aoVerDeNovo} />;
  }
}

function Numero({ valor, rotulo, atraso }: { valor: number; rotulo: string; atraso: number }) {
  const [ativo, setAtivo] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAtivo(true), atraso);
    return () => clearTimeout(t);
  }, [atraso]);
  const n = useContagem(valor, ativo, 1600);
  return (
    <div className="natal-numero" style={{ animationDelay: `${atraso}ms` }}>
      <strong>{n.toLocaleString("pt-BR")}</strong>
      <span>{rotulo}</span>
    </div>
  );
}

function Numeros({ numeros }: { numeros: NumerosNatal }) {
  return (
    <div className="natal-numeros">
      <p className="natal-sobre">Até aqui</p>
      <h2 className="natal-titulo">
        {numeros.dias ? (
          <>
            <em>{numeros.dias.toLocaleString("pt-BR")}</em> dias de nós dois
          </>
        ) : (
          "Tudo o que já vivemos"
        )}
      </h2>
      <div className="natal-numeros-grade">
        <Numero valor={numeros.memorias} rotulo={numeros.memorias === 1 ? "memória" : "memórias"} atraso={700} />
        <Numero valor={numeros.fotos} rotulo={numeros.fotos === 1 ? "foto" : "fotos"} atraso={1500} />
        <Numero valor={numeros.lugares} rotulo={numeros.lugares === 1 ? "lugar" : "lugares"} atraso={2300} />
      </div>
    </div>
  );
}

// Onde cada polaroide fica na pilha: 0 é a da frente; as de trás aparecem de lado, inclinadas
const PILHA = [
  { x: 0, y: 0, r: -3, s: 1 },
  { x: -12, y: -3, r: -10, s: 0.9 },
  { x: 12, y: 2, r: 9, s: 0.88 },
  { x: 0, y: -7, r: 3, s: 0.84 },
];
const TROCA_FOTO_MS = 2800;

function CenaMemoria({ memoria, ativo }: { memoria: MemoriaNatal; ativo: boolean }) {
  const fotos = memoria.fotos;
  const n = fotos.length;
  const [frente, setFrente] = useState(0);
  const [trocas, setTrocas] = useState(0);

  // A foto da frente vai para o fim da pilha e a próxima aparece inteira
  useEffect(() => {
    if (!ativo || n < 2) return;
    const t = setTimeout(() => {
      setFrente((f) => (f + 1) % n);
      setTrocas((x) => x + 1);
    }, TROCA_FOTO_MS);
    return () => clearTimeout(t);
  }, [ativo, n, frente]);

  return (
    <article className={`memoria ${n ? "" : "sem-foto"} ${ativo ? "" : "parada"}`}>
      <div className="polaroides">
        {n ? (
          <div className="pilha">
            {fotos.map((f, i) => {
              const pos = (i - frente + n) % n;
              const p = PILHA[pos];
              const saindo = trocas > 0 && n > 1 && pos === n - 1;
              return (
                <figure
                  key={f.url}
                  className={`polaroide ${pos === 0 ? "frente" : ""} ${saindo ? "saindo" : ""}`}
                  aria-hidden={pos !== 0}
                  style={{ "--x": `${p.x}%`, "--y": `${p.y}%`, "--r": `${p.r}deg`, "--s": p.s, zIndex: n - pos } as React.CSSProperties}
                >
                  <span className="polaroide-foto">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img key={pos === 0 ? `f${trocas}` : "atras"} src={f.url} alt={pos === 0 ? memoria.titulo : ""} decoding="async" />
                  </span>
                  <figcaption>{memoria.lugar ?? formatarData(memoria.data)}</figcaption>
                </figure>
              );
            })}
            {n > 1 && (
              <span className="pilha-contador" aria-hidden>
                {frente + 1}/{n}
              </span>
            )}
          </div>
        ) : (
          <div className="bola-grande" aria-hidden>
            <span className="bola-grande-fio" />
            <span className="bola-grande-corpo">{memoria.temaIcone}</span>
          </div>
        )}
      </div>

      <div className="memoria-texto">
        <p className="memoria-data">
          <span>{formatarData(memoria.data)}</span>
          {memoria.temaNome && (
            <span className="memoria-tema">
              {memoria.temaIcone} {memoria.temaNome}
            </span>
          )}
        </p>
        <h2 className="memoria-titulo">{memoria.titulo}</h2>
        {memoria.frase && (
          <blockquote className="memoria-frase">
            {memoria.frase.split(/(\s+)/).map((p, i) => (
              <span key={i} style={{ animationDelay: `${900 + i * 45}ms` }}>
                {p}
              </span>
            ))}
          </blockquote>
        )}
        {memoria.lugar && (
          <p className="memoria-lugar">
            <MapPin size={15} aria-hidden /> {memoria.lugar}
          </p>
        )}
        <Link href={`/memorias/${memoria.id}`} className="memoria-abrir">
          Abrir memória
        </Link>
      </div>
    </article>
  );
}

function Destaques({ itens }: { itens: Destaque[] }) {
  return (
    <div className="destaques">
      <p className="natal-sobre">Debaixo da árvore</p>
      <h2 className="natal-titulo">Alguns presentes do nosso ano</h2>
      <ul>
        {itens.map((d, i) => (
          <li key={d.rotulo} className="presente" style={{ animationDelay: `${600 + i * 1000}ms` }}>
            <span className="presente-icone" aria-hidden>{d.icone}</span>
            <span className="presente-texto">
              <small>{d.rotulo}</small>
              <strong>{d.valor}</strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Final({ memorias, aoVerDeNovo }: { memorias: MemoriaNatal[]; aoVerDeNovo: () => void }) {
  // Mosaico com uma foto de cada memória (até 18), espalhadas como cartões pendurados
  const fotos = useMemo(() => memorias.flatMap((m) => (m.fotos[0] ? [m.fotos[0].mini] : [])).slice(-18), [memorias]);
  return (
    <div className="final">
      {fotos.length > 0 && (
        <div className="final-mosaico" aria-hidden>
          {fotos.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" style={{ animationDelay: `${200 + i * 110}ms`, "--giro": `${((i * 37) % 17) - 8}deg` } as React.CSSProperties} />
          ))}
        </div>
      )}
      <p className="natal-sobre">A árvore está completa</p>
      <h1 className="natal-titulo final-titulo">Feliz Natal</h1>
      <p className="natal-texto">
        {memorias.length
          ? `${memorias.length === 1 ? "Uma memória pendurada" : `${memorias.length} memórias penduradas`} na nossa árvore. Que o próximo ano traga muitas mais, juntinhos.`
          : "Que o próximo ano traga muitas memórias para pendurar nessa árvore, juntinhos."}
      </p>
      <div className="final-botoes">
        {memorias.length > 0 && (
          <button type="button" className="natal-comecar" onClick={aoVerDeNovo}>
            <RotateCcw size={17} aria-hidden /> Ver de novo
          </button>
        )}
        <Link href="/" className="natal-secundario">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
