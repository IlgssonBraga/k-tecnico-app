import type { Fixture, Game, LeagueId } from './types';
export interface Linha { id: string; j: number; v: number; e: number; d: number; gp: number; gc: number; sg: number; pts: number }

/** Ordem oficial: pontos → gols marcados → saldo → vitórias → confronto direto. */
export function classificar(times: string[], jogos: Fixture[]): Linha[] {
  const m = new Map<string, Linha>(times.map((id) => [id, { id, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, pts: 0 }]));
  const val = jogos.filter((f) => f.ok && m.has(f.h) && m.has(f.a));
  for (const f of val) {
    const h = m.get(f.h)!, a = m.get(f.a)!; h.j++; a.j++; h.gp += f.hs; h.gc += f.as; a.gp += f.as; a.gc += f.hs;
    if (f.hs > f.as) { h.v++; a.d++; h.pts += 3; } else if (f.hs < f.as) { a.v++; h.d++; a.pts += 3; } else { h.e++; a.e++; h.pts++; a.pts++; }
  }
  const l = [...m.values()]; for (const x of l) x.sg = x.gp - x.gc;
  const direto = (x: string, y: string) => { let s = 0; for (const f of val) { if (f.h === x && f.a === y) s += Math.sign(f.hs - f.as); else if (f.h === y && f.a === x) s -= Math.sign(f.hs - f.as); } return s; };
  return l.sort((a, b) => b.pts - a.pts || b.gp - a.gp || b.sg - a.sg || b.v - a.v || -direto(a.id, b.id) || (a.id < b.id ? -1 : 1));
}
export const tabela = (g: Game, lg: LeagueId) => classificar(g.ligas[lg], g.jogos.filter((f) => f.lg === lg));
export const posicao = (g: Game, id: string) => { const c = g.clubes[id]; return tabela(g, c.lg).findIndex((x) => x.id === id) + 1; };
