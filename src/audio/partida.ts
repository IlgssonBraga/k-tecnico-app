import type { Ev, Partida } from '../match/engine';
import type { Som } from './sons';

/** Sons de um lance, na visão do técnico em `lado`. O segundo número é o atraso em segundos. */
export function sonsDoLance(e: Ev, lado: 0 | 1): [Som, number][] {
  const meu = e.t === lado;
  switch (e.tipo) {
    case 'gol': return [[meu ? 'gol' : 'golContra', 0]];
    case 'falta': return [['falta', 0]];
    case 'amarelo': return [['amarelo', 0.25]];
    case 'vermelho': return [['vermelho', 0.35], ['expulsao', 1.3]];
    case 'penalti': return [['penalti', 0]];
    case 'sub': return [['sub', 0]];
    case 'lesao': return [['lesao', 0.2]];
    case 'var': return e.t === -1 ? [['var', 0]] : [[meu !== e.txt.startsWith('Expulsão') ? 'varSim' : 'varNao', 0]];
    case 'defesa': return [['defesa', 0]];
    case 'trave': return [['trave', 0]];
    case 'chute': return [['uuh', 0]];
    case 'escanteio': return [['escanteio', 0]];
    case 'impedimento': return [['apito', 0]];
    case 'info': return /^(Começa|Bola rolando)/.test(e.txt) ? [['inicio', 0]] : /^(Intervalo|Fim|Tudo igual)/.test(e.txt) ? [['fim', 0]] : /^Pausa/.test(e.txt) ? [['apito', 0]] : [];
    default: return [];
  }
}
/** Tensão da arquibancada (0 a 1): bola perto do gol, placar apertado no fim, bola parada perigosa e VAR. */
export function tensao(p: Partida): number {
  const x = p.b.x / 105, perto = Math.max(0, Math.abs(x - 0.5) * 2 - 0.45) / 0.55; const min = p.minuto(), dif = Math.abs(p.placar[0] - p.placar[1]); const fim = min >= 78 ? Math.min(1, (min - 78) / 12) * (dif <= 1 ? 1 : 0.25) : 0;
  let t = 0.12 + perto * 0.42 + fim * 0.38 + (p.mata ? 0.08 : 0); if (p.rei?.tipo === 'penalti') t = Math.max(t, 0.95); if (p.revisao) t = Math.max(t, 0.6); return Math.min(1, t);
}
