// Caixinha de música de Natal tocada pelo próprio navegador (Web Audio): Jingle Bells (domínio público),
// em timbre de sino, baixinho e em loop. Só começa depois de um toque, como os navegadores exigem.

const C = 72, D = 74, E = 76, F = 77, G = 79; // notas MIDI, uma oitava acima do dó central

// [nota, duração em tempos]
const REFRAO: [number, number][] = [
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [G, 1], [G, 1], [F, 1], [D, 1], [C, 4],
];
// Baixo: uma nota a cada compasso de 4 tempos
const BAIXO = [48, 48, 48, 48, 53, 48, 43, 43, 48, 48, 48, 48, 53, 48, 43, 48];
const TEMPO_S = 60 / 128;
const DURACAO_TOTAL = REFRAO.reduce((s, [, d]) => s + d, 0);

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export class Caixinha {
  private ctx: AudioContext | null = null;
  private saida: GainNode | null = null;
  private relogio: ReturnType<typeof setInterval> | null = null;
  private proximaVolta = 0;

  get tocando() {
    return this.relogio !== null;
  }

  tocar() {
    if (this.relogio) return;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.saida = this.ctx.createGain();
      // Eco curto para soar como caixinha
      const eco = this.ctx.createDelay();
      eco.delayTime.value = 0.23;
      const volta = this.ctx.createGain();
      volta.gain.value = 0.28;
      this.saida.connect(this.ctx.destination);
      this.saida.connect(eco);
      eco.connect(volta);
      volta.connect(eco);
      volta.connect(this.ctx.destination);
    }
    void this.ctx.resume();
    const agora = this.ctx.currentTime;
    this.saida!.gain.cancelScheduledValues(agora);
    this.saida!.gain.setValueAtTime(0.0001, agora);
    this.saida!.gain.exponentialRampToValueAtTime(0.22, agora + 0.6);
    this.proximaVolta = agora + 0.1;
    const agendar = () => {
      if (!this.ctx) return;
      // Agenda a próxima volta do refrão quando faltar pouco para acabar a atual
      while (this.proximaVolta < this.ctx.currentTime + 2) {
        this.agendarRefrao(this.proximaVolta);
        this.proximaVolta += DURACAO_TOTAL * TEMPO_S + TEMPO_S * 4;
      }
    };
    agendar();
    this.relogio = setInterval(agendar, 500);
  }

  parar() {
    if (this.relogio) clearInterval(this.relogio);
    this.relogio = null;
    if (!this.ctx || !this.saida) return;
    const agora = this.ctx.currentTime;
    this.saida.gain.cancelScheduledValues(agora);
    this.saida.gain.setValueAtTime(this.saida.gain.value, agora);
    this.saida.gain.exponentialRampToValueAtTime(0.0001, agora + 0.4);
    const ctx = this.ctx;
    setTimeout(() => {
      if (!this.relogio) void ctx.suspend();
    }, 500);
  }

  fechar() {
    this.parar();
    void this.ctx?.close();
    this.ctx = null;
    this.saida = null;
  }

  private agendarRefrao(inicio: number) {
    let t = inicio;
    for (const [nota, dur] of REFRAO) {
      this.sino(freq(nota), t, 0.5);
      t += dur * TEMPO_S;
    }
    BAIXO.forEach((nota, i) => this.sino(freq(nota), inicio + i * 4 * TEMPO_S, 0.22, 2.4));
  }

  // Timbre de sino: fundamental + parcial agudo que some rápido
  private sino(f: number, t: number, volume: number, decaimento = 1.4) {
    const ctx = this.ctx!;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decaimento);
    env.connect(this.saida!);

    const base = ctx.createOscillator();
    base.type = "sine";
    base.frequency.value = f;
    base.connect(env);

    const brilho = ctx.createOscillator();
    const envBrilho = ctx.createGain();
    brilho.type = "sine";
    brilho.frequency.value = f * 4.01;
    envBrilho.gain.setValueAtTime(0.0001, t);
    envBrilho.gain.exponentialRampToValueAtTime(volume * 0.25, t + 0.005);
    envBrilho.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    brilho.connect(envBrilho);
    envBrilho.connect(this.saida!);

    base.start(t);
    brilho.start(t);
    base.stop(t + decaimento + 0.05);
    brilho.stop(t + 0.4);
  }
}
