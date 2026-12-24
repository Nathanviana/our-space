import "./natal.css";

// Enquanto as memórias chegam: céu de Natal com a árvore piscando
export default function CarregandoNatal() {
  return (
    <div className="natal natal-carregando" aria-busy="true" aria-label="Preparando a retrospectiva">
      <div className="natal-ceu" aria-hidden />
      <span className="natal-carregando-arvore" aria-hidden>🎄</span>
      <p>Pendurando os enfeites…</p>
    </div>
  );
}
