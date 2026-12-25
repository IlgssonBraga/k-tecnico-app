/**
 * Copa nacional no formato da edição 2026-27: jogo único do começo ao fim, com a fase final no ano seguinte.
 * Preliminar (K5) → 1ª fase (K3 e K4) → 2ª (Liga 2) → 3ª (Liga 1) → oitavas (4 melhores da Liga 1) → quartas → semifinal → final.
 */
import type { Copa, Fixture, Game } from './types';
import { Rng } from './rng';
import { CLUBES, COPA_K3, COPA_K4, COPA_K5 } from '../data/clubs';
import { REGRAS } from '../data/rules';
import { novoFix } from './calendar';
import { desmontar, montarMenor, naLiga } from './clube';
import { disputa } from '../match/quickSim';

const V = (rod: number, n: number) => Array.from({ length: n }, (_, i) => `V:${rod}:${i}`);
const fix = (ano: number, rod: number, i: number, h: string, a: string): Fixture => novoFix(`copa${ano}-${rod}-${i}`, 'copa', rod, h, a);
function pares(r: Rng, ano: number, rod: number, l: string[]) { const x = r.shuffle([...l]); return Array.from({ length: x.length / 2 }, (_, i) => fix(ano, rod, i, x[i * 2], x[i * 2 + 1])); }
/** Cabeças enfrentam vencedores da fase anterior; o mando é sorteado. */
function comCabecas(r: Rng, ano: number, rod: number, cab: string[], venc: string[]) {
  const v = r.shuffle([...venc]), c = r.shuffle([...cab]); const l: [string, string][] = []; while (c.length && v.length) l.push([c.pop()!, v.pop()!]); for (const s of [c, v]) while (s.length) l.push([s.pop()!, s.pop()!]);
  return r.shuffle(l).map(([a, b], i) => (r.chance(0.5) ? fix(ano, rod, i, a, b) : fix(ano, rod, i, b, a)));
}
export function novaCopa(g: Game, r: Rng): Copa {
  const ano = g.ano; const diretas = (g.diretas ?? []).filter((x) => g.ligas.k1.includes(x)).slice(0, REGRAS.copa.diretas);
  for (const id of [...g.ligas.k1].sort((a, b) => g.clubes[b].rep - g.clubes[a].rep)) if (diretas.length < REGRAS.copa.diretas && !diretas.includes(id)) diretas.push(id);
  const T = REGRAS.copa.times; const k3 = [...g.k3, ...COPA_K3.map((c) => c.id)].slice(0, T.k3), k4 = COPA_K4.map((c) => c.id).slice(0, T.k4), k5 = COPA_K5.map((c) => c.id).slice(0, T.k5);
  const jogos = [...pares(r, ano, 1, k5), ...pares(r, ano, 2, [...k3, ...k4, ...V(1, 4)]), ...comCabecas(r, ano, 3, g.ligas.k2, V(2, 13)), ...comCabecas(r, ano, 4, g.ligas.k1.filter((x) => !diretas.includes(x)), V(3, 14)), ...comCabecas(r, ano, 5, diretas, V(4, 12))];
  return { ano, jogos, diretas, camp: null, vice: null };
}
const faseFinal = (r: Rng, ano: number, l: string[]) => [...pares(r, ano, 6, l), fix(ano, 7, 0, 'V:6:0', 'V:6:1'), fix(ano, 7, 1, 'V:6:2', 'V:6:3'), fix(ano, 8, 0, 'V:7:0', 'V:7:1')];
/** Edição que já está nas quartas quando a carreira começa. Em 2027 usa os equivalentes dos oito classificados reais. */
export function copaEmAndamento(g: Game, r: Rng): Copa {
  const ano = g.ano - 1; const reais = ['daejeon', 'gwangju', 'pohang', 'anyang', 'dangjin', 'gimpo', 'gangwon', 'bucheon'];
  const l = g.ano === REGRAS.anoInicial ? reais : [...r.shuffle([...g.ligas.k1]).slice(0, 6), ...r.shuffle([...g.ligas.k2]).slice(0, 2)]; return { ano, jogos: faseFinal(r, ano, l), diretas: [], camp: null, vice: null };
}
export const jogosFase = (c: Copa | null | undefined, rod: number) => (c ? c.jogos.filter((f) => f.rod === rod) : []);
export const vencedor = (f: Fixture) => (!f.ok ? null : f.hs > f.as ? f.h : f.hs < f.as ? f.a : (f.pens?.[0] ?? 1) > (f.pens?.[1] ?? 0) ? f.h : f.a);
export const nomeEdicao = (ano: number) => `${ano}-${String(ano + 1).slice(2)}`;
/** Última fase em que o clube aparece e se ainda está vivo. */
export function situacaoCopa(c: Copa | null | undefined, id: string): { rod: number; vivo: boolean; campeao: boolean } | null {
  if (!c) return null; const l = c.jogos.filter((f) => f.h === id || f.a === id); if (!l.length) return null; const u = l.reduce((a, b) => (b.rod > a.rod ? b : a)); return { rod: u.rod, vivo: !u.ok || (vencedor(u) === id && u.rod < 8), campeao: c.camp === id };
}

/** Jogo entre dois times que não têm elenco no jogo: só o placar. */
export function jogoMenor(r: Rng, f: Fixture) {
  const d = (CLUBES[f.h].forca - CLUBES[f.a].forca) * 0.05; f.hs = r.poisson(1.35 * Math.exp(d)); f.as = r.poisson(1.15 * Math.exp(-d)); f.ok = true;
  if (f.hs === f.as) { f.hs += r.poisson(0.4); f.as += r.poisson(0.35); } if (f.hs === f.as) f.pens = disputa(r, 50, 50);
}
/** Depois de uma fase: preenche a próxima, sorteia a fase final após as oitavas e desfaz times menores eliminados. */
export function avancarCopa(g: Game, r: Rng, rod: number) {
  const c = g.copa; if (!c) return; const l = jogosFase(c, rod); if (!l.length || l.some((f) => !f.ok)) return; const v = l.map((f) => vencedor(f)!);
  for (const f of c.jogos) for (const k of ['h', 'a'] as const) { const m = f[k].split(':'); if (m[0] === 'V' && +m[1] === rod) f[k] = v[+m[2]]; }
  if (rod === 5) c.jogos.push(...faseFinal(r, c.ano, v)); if (rod === 8) { c.camp = v[0]; c.vice = l[0].h === v[0] ? l[0].a : l[0].h; (g.copaHist ??= []).unshift({ ano: c.ano, camp: c.camp, vice: c.vice }); }
  const fica = new Set([...(rod < 8 ? v : []), ...g.ties.flatMap((t) => [t.a, t.b])]); for (const id of Object.keys(g.clubes)) if (!naLiga(g, id) && !fica.has(id)) desmontar(g, id);
}
/** Garante elenco para os times menores que vão enfrentar clubes das ligas nesta fase. */
export function prepararCopa(g: Game, rod: number) { for (const f of jogosFase(g.copa, rod)) if (naLiga(g, f.h) || naLiga(g, f.a)) for (const id of [f.h, f.a]) if (!naLiga(g, id)) montarMenor(g, id); }
