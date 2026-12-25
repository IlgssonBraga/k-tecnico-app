import type { ClubState, Game, LeagueId, Player } from './types';
import { Rng, clamp, hash } from './rng';
import { CLUBES } from '../data/clubs';
import { REGRAS } from '../data/rules';
import { NOMES_FORM } from '../data/formations';
import { PAPEIS, gerarElenco, novoStaff, novoTecnico } from './players';
import { taticaPadrao } from './lineup';
import { garantirPatro } from './patrocinio';

export const forcaAlvo = (c: ClubState) => (c.id === REGRAS.militar ? 64 : 36 + c.rep * 0.47);
export function novoClube(g: Game, r: Rng, id: string, lg: LeagueId): ClubState {
  const d = CLUBES[id]; const rep = d.torcida * 0.4 + d.forca * 0.6; const k1 = lg === 'k1';
  return {
    id, lg, caixa: Math.round((k1 ? 3.6e9 : 1.5e9) * Math.exp((rep - 60) / 28)), torcida: d.torcida, rep, tat: { ...taticaPadrao(r.pick(NOMES_FORM)), press: r.int(2, 4), linha: r.int(2, 4), ritmo: r.int(2, 4), larg: r.int(2, 4) },
    est: { cap: d.cap, gramado: r.int(2, 4), conforto: k1 ? r.int(2, 4) : r.int(1, 3), loja: r.int(1, 3), luz: k1 ? r.int(2, 4) : r.int(1, 3), preco: k1 ? 15000 : 11000, obra: null },
    patro: [], comissao: PAPEIS.map((p) => novoStaff(g, r, p, r.gauss(28 + rep * 0.42, 9), g.ano)).map((s) => ({ ...s, contrato: g.ano + r.int(0, 2) })), academia: clamp(Math.round(rep / 22), 1, 4), focoBase: 'geral',
    tecnico: novoTecnico(r, g.ano), caixaAno: {}, forma: [], pressaoTec: 30, publico: [],
  };
}
export const naLiga = (g: Game, id: string | null | undefined): id is string => !!id && (g.ligas.k1.includes(id) || g.ligas.k2.includes(id));
/** Elenco de um time menor, sempre igual para o mesmo ano: o que se vê na ficha é o que entra em campo. */
function plantelMenor(g: Pick<Game, 'seed' | 'ano'>, id: string): { c: ClubState; l: Player[] } {
  const f = { prox: 0, ano: g.ano } as Game, r = new Rng(hash(`menor-${g.seed}-${g.ano}-${id}`)); const c = novoClube(f, r, id, 'k2'); garantirPatro(f, c);
  const quer: Record<string, number> = { GOL: 2, ZAG: 4, LD: 1, LE: 1, VOL: 2, MC: 3, MEI: 1, PD: 1, PE: 1, ATA: 3 }; const l = gerarElenco(f, r, id, CLUBES[id].forca, g.ano, true).filter((p) => quer[p.pos]-- > 0);
  l.forEach((p, i) => { p.id = `m-${id}-${g.ano}-${i}`; p.num = i + 1; }); return { c, l };
}
const memo = new Map<string, { c: ClubState; l: Player[] }>();
/** Ficha de um clube que ainda não entrou em campo nesta carreira. */
export function espiarMenor(g: Game, id: string) { const k = `${g.seed}-${g.ano}-${id}`; let m = memo.get(k); if (!m) { if (memo.size > 60) memo.clear(); m = plantelMenor(g, id); memo.set(k, m); } return m; }
/** Clube de divisão menor montado só enquanto enfrenta times das ligas. */
export function montarMenor(g: Game, id: string) {
  const { c, l } = plantelMenor(g, id); g.clubes[id] ??= c; const tem = Object.values(g.jogadores).filter((p) => p.clube === id && !p.base); if (tem.length >= 16 && tem.filter((p) => p.pos === 'GOL').length > 1) return;
  const usados = new Set(tem.map((p) => p.num)); const vagas = 20 - tem.length; let n = 1; const gols = tem.filter((p) => p.pos === 'GOL').length;
  for (const p of [...l.filter((x) => x.pos === 'GOL').slice(gols), ...l.filter((x) => x.pos !== 'GOL')].slice(0, vagas)) { while (g.jogadores[p.id]) p.id += 'x'; if (usados.has(p.num)) { while (usados.has(n)) n++; p.num = n; } usados.add(p.num); g.jogadores[p.id] = p; }
}
export function desmontar(g: Game, id: string) { for (const p of Object.values(g.jogadores) as Player[]) if (p.clube === id) delete g.jogadores[p.id]; delete g.clubes[id]; }
