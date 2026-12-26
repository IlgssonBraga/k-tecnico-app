/** Treino semanal do elenco profissional: carga, foco e trabalho individual. Todos os clubes usam as mesmas contas. */
import type { AttrKey, Carga, ClubState, FocoTreino, Game, Player, Treino } from './types';
import type { Rng } from './rng';
import { hash } from './rng';
import { elenco } from './lineup';
import { efeitoComissao, type Efeito } from './comissao';
import { ATTR_NOMES, PESOS } from './players';
import { duracaoLesao, type EfeitoTime } from '../match/quickSim';
import { entrosamento, pesoEntrosa, somarCasa } from './vestiario';
import { noticia } from './noticias';

export const CARGAS: Carga[] = ['leve', 'normal', 'forte'];
/** `evo` multiplica a evolução, `rec` a recuperação do fôlego, `teto` é o máximo de fôlego no fim da semana e `les` o risco de lesão por jogador. */
export const CARGA: Record<Carga, { nome: string; txt: string; evo: number; rec: number; teto: number; les: number }> = {
  leve: { nome: 'Leve', txt: 'Recupera mais rápido e quase não machuca, mas o time evolui menos.', evo: 0.78, rec: 1.25, teto: 100, les: 0.0003 },
  normal: { nome: 'Normal', txt: 'Equilíbrio entre descanso e evolução.', evo: 1, rec: 1, teto: 100, les: 0.0012 },
  forte: { nome: 'Forte', txt: 'Evolui cerca de 25% mais. O time chega mais cansado ao jogo e o risco de lesão aumenta.', evo: 1.25, rec: 0.72, teto: 93, les: 0.0065 },
};
export const FOCO_TREINO: Record<FocoTreino, { nome: string; txt: string; at: AttrKey[] }> = {
  geral: { nome: 'Geral', txt: 'Um pouco de tudo, sem preparo especial para o jogo.', at: [] }, fisico: { nome: 'Físico', txt: 'O time cansa menos no próximo jogo.', at: ['res', 'vel'] },
  ataque: { nome: 'Ataque', txt: 'Finalização e drible um pouco melhores no próximo jogo.', at: ['fin', 'dri'] }, defesa: { nome: 'Defesa', txt: 'Desarme e marcação um pouco melhores no próximo jogo.', at: ['des'] },
  passe: { nome: 'Passe', txt: 'Troca de passes um pouco melhor no próximo jogo.', at: ['pas'] }, parada: { nome: 'Bola parada', txt: 'Jogo aéreo um pouco melhor no próximo jogo.', at: ['cab', 'pas'] },
  entrosa: { nome: 'Entrosamento', txt: 'Quem chegou há pouco se encaixa mais rápido.', at: [] },
};
export const FOCOS_TREINO = Object.keys(FOCO_TREINO) as FocoTreino[];
export const MAX_INDIV = 3;
export const treinoDe = (c: ClubState): Treino => (c.treino ??= { carga: 'normal', foco: 'geral', indiv: [], auto: true });

/** Dias até o próximo compromisso da liga do clube, contados da data `i` do calendário. */
export function diasAte(g: Game, id: string, i = g.turno): number { const a = g.turnos[i], lg = g.clubes[id]?.lg ?? 'k1'; if (!a) return 7; for (let k = i + 1; k < g.turnos.length; k++) if (g.turnos[k][lg] || g.turnos[k].po) return Math.max(1, Math.round((Date.parse(g.turnos[k].data) - Date.parse(a.data)) / 864e5)); return 14; }
/** O que o auxiliar (ou a IA) escolheria para a semana. */
export function treinoAuto(g: Game, id: string, el = elenco(g, id)): { carga: Carga; foco: FocoTreino } {
  const c = g.clubes[id], d = diasAte(g, id), l = c.tat.xi.map((x) => g.jogadores[x]).filter((p) => p?.clube === id), f = l.length ? l.reduce((s, p) => s + p.cond, 0) / l.length : 90; const pre = !!g.turnos[g.turno]?.pre;
  const carga: Carga = d <= 4 || f < 62 ? 'leve' : pre || d >= 13 ? 'forte' : 'normal'; if (pre) return { carga, foco: g.turno % 2 ? 'entrosa' : 'fisico' };
  if (el.length && entrosamento(g, c.tat.xi) < 40) return { carga, foco: 'entrosa' }; return { carga, foco: (['ataque', 'defesa', 'passe', 'parada', 'fisico', 'geral'] as const)[hash(`treino-${id}-${g.ano}-${g.turno}`) % 6] };
}
export const treinoValendo = (g: Game, id: string, el?: Player[]) => { const t = treinoDe(g.clubes[id]); return t.auto ? { ...t, ...treinoAuto(g, id, el) } : t; };
/** Atributo que o treino puxa para este jogador: o individual, ou um do foco que pese na posição dele. */
export function alvoTreino(r: Rng, t: Pick<Treino, 'foco' | 'indiv'>, p: Player): AttrKey | 'geral' { const i = t.indiv.find((x) => x[0] === p.id); if (i) return i[1]; const l = FOCO_TREINO[t.foco].at.filter((k) => PESOS[p.pos][k]); return l.length ? r.pick(l) : 'geral'; }
/** Machucados do treino e tempo de casa de quem treinou entrosamento. */
export function treinar(g: Game, r: Rng, id: string, el: Player[]): ReturnType<typeof treinoValendo> {
  const c = g.clubes[id], t = treinoValendo(g, id, el), e = efeitoComissao(c), eu = id === g.carreira.clube; treinoDe(c).pronto = t.foco; if (eu) treinoDe(c).indiv = t.indiv.filter(([x]) => g.jogadores[x]?.clube === id);
  for (const p of el) {
    if (p.lesao > 0 || p.sel) continue; if (t.foco === 'entrosa') somarCasa(p);
    if (r.chance(CARGA[t.carga].les * e.les * (1.5 - p.cond / 200))) { p.lesao = Math.max(1, Math.round(Math.min(9, duracaoLesao(r)) * e.cura)); if (eu) noticia(g, 'medico', `${p.nome} se machuca no treino`, `Volta em cerca de ${p.lesao} rodada(s).`); }
  }
  return t;
}
/** Tudo o que pesa no time em campo: comissão, entrosamento e o treino da semana que passou. */
export function efeitoTime(g: Game, id: string, xi = g.clubes[id]?.tat.xi ?? []): Efeito & EfeitoTime {
  const c = g.clubes[id], e = efeitoComissao(c); if (!c) return e; const f = c.treino?.pronto; return { ...e, rend: e.rend * (1 + pesoEntrosa(entrosamento(g, xi))), fol: e.fol * (f === 'fisico' ? 0.96 : 1), foco: f };
}
export const nomeAttr = (k: AttrKey) => ATTR_NOMES[k];
