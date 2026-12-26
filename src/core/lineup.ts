import type { Game, Player, Tactics } from './types';
import { FORMACOES, NOMES_FORM } from '../data/formations';
import { REGRAS, maxRelacionados } from '../data/rules';
import { ovr, ovrEm } from './players';

export function elenco(g: Game, id: string) { const l: Player[] = []; for (const p of Object.values(g.jogadores)) { if (p.clube === id && !p.base) l.push(p); } return l; }
/** Todos os elencos de uma vez. Use só enquanto ninguém troca de clube. */
export function agrupar(g: Game): Record<string, Player[]> { const o: Record<string, Player[]> = {}; for (const p of Object.values(g.jogadores)) if (p.clube && !p.base) (o[p.clube] ??= []).push(p); return o; }
export const emprestados = (g: Game, dono: string) => Object.values(g.jogadores).filter((p) => p.emp?.dono === dono);
export const garotos = (g: Game, id: string) => Object.values(g.jogadores).filter((p) => p.clube === id && p.base);
export const disponivel = (p: Player) => p.lesao <= 0 && p.susp <= 0 && !p.sel;
export const estrangeiro = (p: Player) => p.nat !== 'KOR';
export const sub22 = (p: Player, ano: number) => ano - p.ano <= REGRAS.idadeSub22;
const nota = (p: Player, s: Parameters<typeof ovrEm>[1]) => ovrEm(p, s) * (0.72 + (0.28 * p.cond) / 100) + (p.moral - 60) * 0.02;

export const taticaPadrao = (form = '4-2-3-1'): Tactics => ({ form, xi: [], banco: [], pos: null, func: Array(11).fill(0), ment: 3, press: 3, linha: 3, larg: 3, ritmo: 3, pen: null, falta: null, esc: null });

/** Escala os 11 melhores disponíveis e o banco, respeitando estrangeiros e sub-22. */
/** Limite de estrangeiros da liga do clube. */
export const limiteEst = (g: Partial<Game>, id?: string | null) => REGRAS.estrangeiros[(id && g.clubes?.[id]?.lg) || 'k1'];
export function escalar(g: Pick<Game, 'ano'> & Partial<Game>, times: Player[], t: Tactics): Tactics {
  const slots = FORMACOES[t.form] ?? FORMACOES['4-2-3-1']; const disp = times.filter(disponivel);
  const est = disp.filter(estrangeiro).sort((a, b) => ovr(b) - ovr(a)).slice(0, limiteEst(g, times[0]?.clube));
  const pool = disp.filter((p) => !estrangeiro(p) || est.includes(p));
  const usado = new Set<string>(); const xi: string[] = Array(11).fill('');
  // preenche primeiro as posições com menos opções boas
  const ordem = slots.map((s, i) => ({ i, s, n: pool.filter((p) => p.pos === s.pos).length })).sort((a, b) => (a.s.pos === 'GOL' ? -1 : b.s.pos === 'GOL' ? 1 : a.n - b.n));
  for (const { i, s } of ordem) {
    let m: Player | null = null, mv = -1;
    for (const p of pool) { if (usado.has(p.id) || (p.pos === 'GOL') !== (s.pos === 'GOL')) continue; const v = nota(p, s.pos); if (v > mv) { mv = v; m = p; } }
    if (!m) m = pool.find((p) => !usado.has(p.id)) ?? null;
    if (m) { xi[i] = m.id; usado.add(m.id); }
  }
  // melhora por trocas: tira craques de posições improvisadas
  const V = (id: string, i: number) => { const p = pool.find((x) => x.id === id); return p && (p.pos === 'GOL') === (slots[i].pos === 'GOL') ? nota(p, slots[i].pos) : 0; };
  for (let n = 0, mudou = true; mudou && n < 6; n++) {
    mudou = false;
    for (let i = 1; i < 11; i++) { for (let j = i + 1; j < 11; j++) if (V(xi[j], i) + V(xi[i], j) > V(xi[i], i) + V(xi[j], j) + 0.01) { [xi[i], xi[j]] = [xi[j], xi[i]]; mudou = true; } for (const p of pool) if (!usado.has(p.id) && V(p.id, i) > V(xi[i], i) + 0.01) { usado.delete(xi[i]); usado.add(p.id); xi[i] = p.id; mudou = true; } }
  }
  const nt = { ...t, xi };
  nt.banco = montarBanco(g, pool, xi);
  const tit = xi.map((id) => pool.find((p) => p.id === id)).filter(Boolean) as Player[];
  const melhor = (k: 'fin' | 'pas') => [...tit].filter((p) => p.pos !== 'GOL').sort((a, b) => b.at[k] - a.at[k])[0]?.id ?? null;
  for (const [k, a] of [['pen', 'fin'], ['falta', 'pas'], ['esc', 'pas']] as const) if (!nt[k] || !xi.includes(nt[k]!)) nt[k] = melhor(a);
  return nt;
}

export function montarBanco(g: Pick<Game, 'ano'> & Partial<Game>, times: Player[], xi: string[]): string[] {
  const disp = times.filter(disponivel); const tit = disp.filter((p) => xi.includes(p.id)); const resto = disp.filter((p) => !xi.includes(p.id)).sort((a, b) => ovr(b) - ovr(a));
  let vagasEst = limiteEst(g, times[0]?.clube) - tit.filter(estrangeiro).length; const banco: Player[] = [];
  const entra = (p?: Player) => { if (!p || banco.includes(p) || (estrangeiro(p) && vagasEst <= 0)) return; if (estrangeiro(p)) vagasEst--; banco.push(p); };
  entra(resto.find((p) => p.pos === 'GOL' && !estrangeiro(p)) ?? resto.find((p) => p.pos === 'GOL'));
  const jovens = () => [...tit, ...banco].filter((p) => sub22(p, g.ano)).length;
  for (const p of resto.filter((x) => sub22(x, g.ano) && x.pos !== 'GOL')) if (jovens() < REGRAS.minSub22) entra(p);
  for (const grupo of [['ZAG'], ['LD', 'LE'], ['VOL', 'MC'], ['MEI', 'PD', 'PE'], ['ATA']]) if (banco.length < 9) entra(resto.find((p) => grupo.includes(p.pos) && !banco.includes(p) && (!estrangeiro(p) || vagasEst > 0)));
  for (const p of resto) if (banco.length < 9 && p.pos !== 'GOL') entra(p);
  return banco.slice(0, maxRelacionados(jovens()) - 11).map((p) => p.id);
}

/** Lista de problemas que impedem a escalação de ir a campo. */
export function validarEscala(g: Game, clube: string, t: Tactics, jovem = false): string[] {
  const e: string[] = []; const P = (id: string) => g.jogadores[id]; const vale = (p?: Player) => !!p && p.clube === clube && !!p.base === jovem; const xi = t.xi.filter(Boolean).map(P).filter(vale); const bn = t.banco.map(P).filter(vale);
  if (xi.length < 11) e.push(`Faltam ${11 - xi.length} titular(es).`);
  if (new Set([...t.xi, ...t.banco].filter(Boolean)).size < t.xi.filter(Boolean).length + t.banco.length) e.push('Há jogador repetido na lista.');
  for (const p of [...xi, ...bn]) if (!disponivel(p)) e.push(`${p.nome} está ${p.lesao > 0 ? 'lesionado' : p.sel ? 'com a seleção' : 'suspenso'}.`);
  if (jovem) { for (const p of [...xi, ...bn]) if (g.ano - p.ano > REGRAS.jovem.idadeMax) e.push(`${p.nome} passou da idade do Sub-18.`); return e; }
  const est = [...xi, ...bn].filter(estrangeiro).length, lim = limiteEst(g, clube); if (est > lim) e.push(`${est} estrangeiros relacionados: o limite é ${lim}.`);
  const j = [...xi, ...bn].filter((p) => sub22(p, g.ano)).length; const mx = maxRelacionados(j);
  if (xi.length + bn.length > mx) e.push(`Com ${j} sub-22 na lista, você só pode levar ${mx} jogadores.`);
  return e;
}
export function forcaTime(g: Game, id: string, el = elenco(g, id)): number {
  const l = el.map(ovr).sort((a, b) => b - a).slice(0, 15); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 50;
}
export const formacaoAleatoria = (n: number) => NOMES_FORM[n % NOMES_FORM.length];
