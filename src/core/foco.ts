/** Foco do ano: o objetivo que a diretoria mais valoriza. Varia com a força do clube, a liga e o ano. */
import type { ClubState, Foco, Game, LeagueId } from './types';
import { hash } from './rng';
import { CLUBES } from '../data/clubs';
import { REGRAS } from '../data/rules';
import { situacaoCopa } from './copa';
import { posicao, tabela } from './standings';
import { elenco, forcaTime, sub22 } from './lineup';
import { won } from './fmt';

export interface DefFoco { nome: (lg: LeagueId) => string; desc: string; /** Posição de força (0 = o mais forte) a partir da qual a diretoria aceita este alvo. */ min: Partial<Record<LeagueId, number>>; ganha: [number, number]; perde: number }
const L = (lg: LeagueId) => (lg === 'k1' ? 'Liga 1' : 'Liga 2');
export const JOVENS = { n: 6, jogos: 18 }, CASA = 0.45;
export const FOCOS: Record<Foco, DefFoco> = {
  liga: { nome: (lg) => `Ganhar a ${L(lg)}`, desc: 'Terminar em primeiro.', min: { k1: 0, k2: 0 }, ganha: [12, 2], perde: 4 },
  copa: { nome: () => 'Ganhar a Copa', desc: 'Levantar a taça. A fase final é em maio e junho.', min: { k1: 0, k2: 0 }, ganha: [25, 7], perde: 8 },
  acesso: { nome: () => 'Subir para a Liga 1', desc: 'Subir direto ou pelos confrontos de acesso.', min: { k2: 0 }, ganha: [12, 2], perde: 5 },
  top4: { nome: () => 'Terminar entre os 4 primeiros', desc: 'Garante vaga direta nas oitavas da próxima Copa.', min: { k1: 2 }, ganha: [10, 2], perde: 4 },
  playoff: { nome: () => 'Chegar ao playoff', desc: 'Ficar entre os 5 melhores que podem subir.', min: { k2: 3 }, ganha: [10, 1.5], perde: 4 },
  quartas: { nome: () => 'Chegar às quartas da Copa', desc: 'Passar das oitavas, em agosto.', min: { k1: 3 }, ganha: [10, 2], perde: 4 },
  zebra: { nome: () => 'Eliminar um time da Liga 1', desc: 'Derrubar um clube da elite na Copa.', min: { k2: 3 }, ganha: [11, 2], perde: 3 },
  metade: { nome: () => 'Terminar na metade de cima', desc: 'Ficar na parte de cima da tabela.', min: { k1: 4, k2: 5 }, ganha: [9, 1.5], perde: 5 },
  rival: { nome: () => 'Terminar à frente do rival', desc: 'O que vale é olhar o vizinho de cima para baixo.', min: { k1: 3, k2: 4 }, ganha: [9, 1], perde: 5 },
  casa: { nome: () => 'Mandar em casa', desc: `Vencer pelo menos ${CASA * 100}% dos jogos em casa pela liga.`, min: { k1: 4, k2: 4 }, ganha: [8, 1], perde: 4 },
  base: { nome: () => 'Dar espaço aos jovens', desc: `Ter ${JOVENS.n} jogadores sub-22 com ${JOVENS.jogos} jogos ou mais na liga.`, min: { k1: 3, k2: 4 }, ganha: [8, 1], perde: 5 },
  financas: { nome: () => 'Fechar o ano no azul', desc: 'Arrecadar mais do que gastar até dezembro.', min: { k1: 5, k2: 5 }, ganha: [8, 1], perde: 6 },
  permanencia: { nome: (lg) => (lg === 'k1' ? 'Escapar do rebaixamento' : 'Não terminar em último'), desc: 'Fugir também dos confrontos de permanência.', min: { k1: 8, k2: 9 }, ganha: [10, 1.5], perde: 7 },
};
export const textoFoco = (lg: LeagueId, f: Foco | undefined) => FOCOS[f ?? 'liga'].nome(lg);
/** Focos em que a Copa pesa mais do que a liga. */
export const focoCopa = (f: Foco | undefined) => f === 'copa' || f === 'quartas' || f === 'zebra';

const FAIXAS: Record<LeagueId, [number, Foco[]][]> = {
  k1: [[3, ['liga']], [5, ['copa', 'top4']], [8, ['copa', 'top4', 'quartas', 'metade']], [11, ['quartas', 'metade', 'rival', 'casa', 'base']], [99, ['permanencia', 'permanencia', 'financas', 'base', 'casa', 'rival']]],
  k2: [[2, ['liga']], [5, ['acesso', 'acesso', 'liga']], [8, ['playoff', 'acesso', 'zebra', 'copa']], [11, ['playoff', 'metade', 'zebra', 'base', 'casa', 'rival']], [99, ['permanencia', 'financas', 'base', 'zebra', 'metade', 'casa']]],
};
/** Escolha da diretoria: os fortes miram títulos; medianos e fracos têm alvos variados, que mudam de ano para ano. */
export function focosDe(lista: { id: string; f: number }[], lg: LeagueId, ano: number = REGRAS.anoInicial): Record<string, Foco> {
  const o: Record<string, Foco> = {}; const ids = new Set(lista.map((x) => x.id));
  [...lista].sort((a, b) => b.f - a.f).forEach((x, i) => { const l = FAIXAS[lg].find(([n]) => i < n)![1].filter((f) => f !== 'rival' || ids.has(CLUBES[x.id].rival)); o[x.id] = x.id === REGRAS.militar ? 'metade' : l[hash(`foco-${x.id}-${ano}`) % l.length]; }); return o;
}
export const posForca = (g: Game, id: string) => { const f = forcaTime(g, id); return g.ligas[g.clubes[id].lg].filter((x) => x !== id && forcaTime(g, x) > f).length; };
export type Dificuldade = 'Fácil' | 'Possível' | 'Difícil' | 'Quase impossível';
/** Objetivos que a diretoria aceita discutir, com a dificuldade para este elenco. */
export function opcoesFoco(g: Game, id: string): { f: Foco; dif: Dificuldade }[] {
  const c = g.clubes[id], i = posForca(g, id), n = g.ligas[c.lg].length, rv = CLUBES[id].rival; const alvo: Partial<Record<Foco, number>> = { liga: 1, acesso: 2, top4: 4, playoff: 5, metade: Math.ceil(n / 2), permanencia: c.lg === 'k1' ? n - 3 : n - 1 };
  const dif = (f: Foco): Dificuldade => { const a = alvo[f]; if (a) { const d = a - (i + 1); return d >= 4 ? 'Fácil' : d >= 0 ? 'Possível' : d >= -4 ? 'Difícil' : 'Quase impossível'; } if (f === 'copa') return i < 5 && c.lg === 'k1' ? 'Difícil' : 'Quase impossível'; if (f === 'quartas') return i < 6 ? 'Possível' : 'Difícil'; if (f === 'zebra') return 'Difícil'; if (f === 'rival') return forcaTime(g, id) >= forcaTime(g, rv) ? 'Possível' : 'Difícil'; return 'Possível'; };
  return (Object.keys(FOCOS) as Foco[]).filter((f) => { const m = FOCOS[f].min[c.lg]; return c.foco === f || (m !== undefined && i >= m && (f !== 'rival' || g.ligas[c.lg].includes(rv))); }).map((f) => ({ f, dif: dif(f) }));
}
const elegiveis = (g: Game) => tabela(g, 'k2').map((x) => x.id).filter((x) => x !== REGRAS.militar);
/** Como está o objetivo agora. No fim do ano, `ok` diz se foi cumprido. */
export function situacaoFoco(g: Game, id: string, sobem?: string[]): { ok: boolean; txt: string } {
  const c: ClubState = g.clubes[id], f = c.foco ?? 'liga'; const jogos = g.jogos.filter((x) => x.ok && (x.h === id || x.a === id)); const pos = posicao(g, id), n = g.ligas[c.lg].length; const lugar = (a: number) => ({ ok: jogos.length > 0 && pos <= a, txt: jogos.length ? `Hoje: ${pos}º lugar. Precisa do ${a}º ou melhor.` : `Precisa do ${a}º lugar ou melhor.` });
  switch (f) {
    case 'liga': return lugar(1); case 'top4': return lugar(4); case 'metade': return lugar(Math.ceil(n / 2)); case 'permanencia': if (c.lg === 'k1') return lugar(n - 3); break;
    case 'copa': { if (g.copaHist?.some((h) => h.ano === g.ano - 1 && h.camp === id)) return { ok: true, txt: 'Taça conquistada!' }; const s = situacaoCopa(g.copa, id); return { ok: false, txt: s?.vivo ? 'Você está vivo na Copa.' : s && g.copa!.ano === g.ano ? 'Eliminado da Copa deste ano.' : 'A próxima edição começa em junho.' }; }
    case 'quartas': { if (g.copa?.ano !== g.ano) return { ok: false, txt: 'A próxima edição começa em junho; as oitavas são em agosto.' }; const s = situacaoCopa(g.copa, id); const ok = (s?.rod ?? 0) >= 6; return { ok, txt: ok ? 'Classificado para as quartas!' : s?.vivo ? 'Você está vivo na Copa.' : 'Eliminado antes das quartas.' }; }
    case 'zebra': return c.zebra === g.ano ? { ok: true, txt: 'Gigante derrubado!' } : { ok: false, txt: 'Nenhum time da Liga 1 eliminado neste ano.' };
    case 'rival': { const r = CLUBES[id].rival; if (g.clubes[r]?.lg !== c.lg) return { ok: false, txt: 'O rival está em outra liga.' }; const p = posicao(g, r); return { ok: jogos.length > 0 && pos < p, txt: jogos.length ? `Você: ${pos}º. Rival: ${p}º.` : 'A disputa começa na 1ª rodada.' }; }
    case 'casa': { const l = jogos.filter((x) => x.h === id), v = l.filter((x) => x.hs > x.as).length; return { ok: l.length > 0 && v / l.length >= CASA, txt: l.length ? `${v} vitória(s) em ${l.length} jogo(s) em casa: ${Math.round((v / l.length) * 100)}%.` : 'Nenhum jogo em casa ainda.' }; }
    case 'base': { const q = elenco(g, id).filter((p) => sub22(p, g.ano) && p.st.j >= JOVENS.jogos).length; return { ok: q >= JOVENS.n, txt: `${q} de ${JOVENS.n} jovens com ${JOVENS.jogos} jogos.` }; }
    case 'financas': { const s = Object.values(c.caixaAno).reduce((a, b) => a + b, 0); return { ok: s > 0, txt: `Saldo do ano: ${won(s)}.` }; }
  }
  const e = elegiveis(g), p = e.indexOf(id) + 1; if (f === 'acesso') return sobem ? { ok: sobem.includes(id), txt: '' } : { ok: jogos.length > 0 && p === 1, txt: `Hoje: ${p}º entre os que podem subir. O 1º sobe direto; do 2º ao 5º, disputa.` };
  return f === 'playoff' ? { ok: jogos.length > 0 && p <= 5, txt: `Hoje: ${p}º entre os que podem subir. Precisa do 5º.` } : { ok: jogos.length > 0 && p < e.length, txt: `Hoje: ${p}º de ${e.length} que correm risco.` };
}
