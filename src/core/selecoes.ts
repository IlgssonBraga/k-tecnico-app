/** Datas FIFA: convocações da Coreia, da Sub-23 e das seleções dos estrangeiros. Os jogos em si não são disputados aqui. */
import type { Game, Player, Pos } from './types';
import { Rng, clamp, hash } from './rng';
import { COPA_ASIA, CORTE_SELECAO, janelasFifa, type JanelaFifa } from '../data/rules';
import { NACOES } from '../data/nations';
import { ovr } from './players';
import { idade } from './idade';
import { agrupar } from './lineup';
import { noticia } from './noticias';

const AFC = new Set(['KOR', 'JPN', 'AUS', 'UZB', 'JOR']);
export const janelaEm = (ano: number, data: string): JanelaFifa | null => [...janelasFifa(ano), ...COPA_ASIA].find((j) => data >= j.ini && data <= j.fim) ?? null;
/** Próxima janela a partir de `data`. */
export const proximaJanela = (ano: number, data: string) => [...COPA_ASIA, ...janelasFifa(ano)].filter((j) => j.fim >= data).sort((a, b) => (a.ini < b.ini ? -1 : 1))[0] ?? null;
const GRUPO: Record<Pos, 'g' | 'd' | 'm' | 'a'> = { GOL: 'g', ZAG: 'd', LD: 'd', LE: 'd', VOL: 'm', MC: 'm', MEI: 'm', PD: 'a', PE: 'a', ATA: 'a' };
/** Vagas para quem joga na liga: o resto da seleção principal atua no exterior. */
const VAGAS = { g: 2, d: 3, m: 2, a: 1 }, VAGAS23 = { k1: { g: 1, d: 4, m: 4, a: 2 }, k2: { g: 1, d: 2, m: 2, a: 2 } };
export const nomeSelecao = (p: Player) => `${p.sel?.jovem ? 'Sub-23 da ' : ''}${NACOES[p.nat].nome}`;

/** Quem vai em cada janela. Um clube cede no máximo quatro e nunca fica sem goleiro. */
export function listaConvocados(g: Game, j: JanelaFifa, dia: string): { p: Player; jovem: boolean }[] {
  const els = agrupar(g), n: Record<string, number> = {}, gk: Record<string, number> = {}; const out: { p: Player; jovem: boolean }[] = []; const todos = [...g.ligas.k1, ...g.ligas.k2].flatMap((id) => els[id] ?? []).filter((p) => p.lesao <= 0 && !p.sel).map((p) => ({ p, f: ovr(p) })).sort((a, b) => b.f - a.f); const fora = new Set<string>();
  const vai = (p: Player, jovem: boolean) => { const c = p.clube!; if (fora.has(p.id) || (n[c] ?? 0) >= 4) return false; if (p.pos === 'GOL') { if ((gk[c] ?? 0) || els[c].filter((q) => q.pos === 'GOL' && q.lesao <= 0).length < 2) return false; gk[c] = 1; } n[c] = (n[c] ?? 0) + 1; fora.add(p.id); out.push({ p, jovem }); return true; };
  const v = { ...VAGAS }; for (const { p, f } of todos) if (p.nat === 'KOR' && f >= CORTE_SELECAO.KOR && v[GRUPO[p.pos]] > 0 && vai(p, false)) v[GRUPO[p.pos]]--;
  for (const { p, f } of todos) if (p.nat !== 'KOR' && f >= (CORTE_SELECAO[p.nat] ?? 80) && (!j.asia || AFC.has(p.nat))) vai(p, false);
  if (!j.asia) { const w = { k1: { ...VAGAS23.k1 }, k2: { ...VAGAS23.k2 } }; for (const { p } of todos) { const q = w[g.clubes[p.clube!].lg]; if (p.nat === 'KOR' && idade(p, dia) <= 22 && q[GRUPO[p.pos]] > 0 && vai(p, true)) q[GRUPO[p.pos]]--; } }
  return out;
}
/** Roda quando o calendário anda: devolve quem voltou e chama os da janela que começa. */
export function selecoes(g: Game, r: Rng) {
  const t = g.turnos[g.turno]; if (!t) return; const eu = g.carreira.clube; const volta: string[] = [];
  for (const p of Object.values(g.jogadores)) {
    if (!p.sel || t.data <= p.sel.ate) continue; const jv = p.sel.jovem; delete p.sel; if (!jv) p.jsel = (p.jsel ?? 0) + r.int(1, 2); p.cond = Math.min(p.cond, r.int(68, 88)); p.moral = clamp(p.moral + (jv ? 3 : 6), 5, 100); const m = r.chance(0.025); if (m) p.lesao = r.int(1, 5);
    if (p.clube === eu && eu) volta.push(m ? `${p.nome} (machucado, ${p.lesao} rodada(s))` : p.nome);
  }
  if (volta.length) noticia(g, 'geral', 'Jogadores voltam das seleções', `${volta.join(', ')}. Eles chegam mais cansados.`);
  const j = janelaEm(g.ano, t.data) ?? null; if (!j || g.selT === j.ini) return; g.selT = j.ini; const l = listaConvocados(g, j, t.data);
  for (const { p, jovem } of l) {
    p.sel = { ate: j.fim, ...(jovem ? { jovem: true } : {}) }; p.moral = clamp(p.moral + 4, 5, 100); if (jovem || p.jsel !== undefined) continue;
    // quem já é veterano na primeira lista não é tratado como estreante
    const vet = idade(p, t.data) >= 26 && !g.selVista; p.jsel = vet ? 3 + (hash(`sel-${p.id}`) % 30) : 0; if (!vet && p.clube === eu) noticia(g, 'geral', `${p.nome} na seleção pela primeira vez`, `Convocado para a seleção: ${NACOES[p.nat].nome}. O valor de mercado sobe.`);
  }
  g.selVista = true; const meus = l.filter((x) => x.p.clube === eu); if (eu && meus.length) noticia(g, 'geral', `Convocados: ${meus.length} do seu elenco`, `${meus.map(({ p, jovem }) => `${p.nome} (${jovem ? 'Sub-23' : NACOES[p.nat].nome})`).join(', ')}. ${j.nome}: ficam fora até ${j.fim.slice(8)}/${j.fim.slice(5, 7)}.`);
}
