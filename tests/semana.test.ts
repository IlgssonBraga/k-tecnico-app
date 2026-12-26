import { describe, expect, it } from 'vitest';
import { concluirTurno, efeitoTime, meuJogo, migrar, novoJogo, virarTemporada } from '../src/core/season';
import { disponivel, elenco, escalar } from '../src/core/lineup';
import { CARGA, treinoAuto, treinoDe } from '../src/core/treino';
import { definirPapel, entrosamento, escolherCapitao, falar, humor, papelDe, pesoEntrosa, podeFalar, vestDe, vestPosJogo, vestVazio } from '../src/core/vestiario';
import { listaConvocados } from '../src/core/selecoes';
import { janelasFifa } from '../src/data/rules';
import { gerarTurnos } from '../src/core/calendar';
import { ovr } from '../src/core/players';
import { Rng } from '../src/core/rng';
import type { Carga, Game } from '../src/core/types';

const novo = (seed = 7, clube = 'daegu') => novoJogo({ seed, nome: 'Teste', nat: 'BRA', face: 1, ano: 1985, clube });
const anda = (g: Game, n: number) => { for (let i = 0; i < n; i++) { g.carreira.confianca = 70; concluirTurno(g); } };

describe('treino', () => {
  it('forte evolui e cansa mais que leve', () => {
    const roda = (carga: Carga) => { let evo = 0, cond = 0, les = 0; for (let s = 1; s <= 4; s++) { const g = novo(s); treinoDe(g.clubes.daegu); Object.assign(g.clubes.daegu.treino!, { carga, foco: 'geral', auto: false }); const j = elenco(g, 'daegu').filter((p) => g.ano - p.ano <= 24).map((p) => ({ p, a: ovr(p) })); let n = 0; for (let i = 0; i < 30; i++) { anda(g, 1); cond += elenco(g, 'daegu').reduce((x, p) => x + p.cond, 0) / elenco(g, 'daegu').length; n++; } evo += j.reduce((x, q) => x + ovr(q.p) - q.a, 0); cond /= n; les += g.news.filter((x) => /no treino/.test(x.tit)).length; } return { evo, cond, les }; };
    const l = roda('leve'), f = roda('forte'); expect(f.evo).toBeGreaterThan(l.evo); expect(f.cond).toBeLessThan(l.cond); expect(f.les).toBeGreaterThan(l.les);
  }, 60000);
  it('o auxiliar poupa em semana curta e o efeito em campo é pequeno', () => {
    const g = novo(); for (let i = 0; i < 55 && g.fase === 'liga'; i++) { const t = treinoAuto(g, 'daegu'); expect(CARGA[t.carga]).toBeTruthy(); const a = g.turnos[g.turno], b = g.turnos.slice(g.turno + 1).find((x) => x.k2 || x.k1); if (b?.k1 && !a.pre && (Date.parse(b.data) - Date.parse(a.data)) / 864e5 <= 4 && g.clubes.daegu.lg === 'k1') expect(t.carga).toBe('leve'); anda(g, 1); }
    for (const id of g.ligas.k1) { const e = efeitoTime(g, id); expect(e.rend).toBeGreaterThan(0.93); expect(e.rend).toBeLessThan(1.06); }
  }, 60000);
});
describe('vestiário', () => {
  it('promessa cumprida sobe o moral; quebrada derruba', () => {
    const g = novo(), r = new Rng(3); g.vest = vestVazio(); const l = elenco(g, 'daegu').filter((p) => p.pos !== 'GOL'), [a, b] = l; expect(falar(g, a.id, 'prometer').ok).toBe(true); expect(podeFalar(g)).toBe(false); expect(falar(g, b.id, 'prometer').ok).toBe(false); vestDe(g).falou = 0; falar(g, b.id, 'prometer'); a.moral = b.moral = 60;
    for (let i = 0; i < 8; i++) vestPosJogo(g, r, 'daegu', { [a.id]: 90 }, [a.id]); expect(vestDe(g).prom).toEqual([]); expect(a.moral).toBeGreaterThan(60); expect(b.moral).toBeLessThan(45); expect(humor(b)).toBe('mal');
  });
  it('lesionado não gasta o prazo da promessa', () => { const g = novo(), r = new Rng(3), a = elenco(g, 'daegu')[4]; falar(g, a.id, 'prometer'); a.lesao = 5; for (let i = 0; i < 9; i++) vestPosJogo(g, r, 'daegu', {}, []); expect(vestDe(g).prom[0].jogos).toBe(0); });
  it('entrosamento cai com reforços e pesa no máximo 2%', () => {
    const g = novo(); const xi = g.clubes.daegu.tat.xi; for (const x of xi) g.jogadores[x].casa = ['daegu', 60]; const antes = entrosamento(g, xi); for (const x of xi.slice(0, 5)) g.jogadores[x].casa = ['seul', 60]; const dep = entrosamento(g, xi); expect(dep).toBeLessThan(antes - 15); for (let e = 0; e <= 100; e++) expect(Math.abs(pesoEntrosa(e))).toBeLessThanOrEqual(0.02);
  });
  it('trocar capitão e rebaixar um titular incomoda', () => {
    const g = novo(); const c = g.jogadores[g.clubes.daegu.cap!]; c.moral = 60; const outro = elenco(g, 'daegu').find((p) => p !== c && g.ano - p.ano < 24)!; escolherCapitao(g, outro.id); expect(g.clubes.daegu.cap).toBe(outro.id); expect(c.moral).toBeLessThan(60);
    const t = elenco(g, 'daegu').find((p) => papelDe(g, p) === 'titular')!; t.moral = 70; expect(definirPapel(g, t.id, 'reserva').ok).toBe(true); expect(t.moral).toBeLessThan(65); expect(definirPapel(g, t.id, 'titular').ok).toBe(false);
  });
});
describe('seleções', () => {
  it('a Liga 1 folga nas datas FIFA sem perder rodadas', () => {
    for (const ano of [2027, 2028, 2029, 2030]) { const t = gerarTurnos(ano, 39, 45); expect(t.filter((x) => x.k1).map((x) => x.k1)).toEqual(Array.from({ length: 39 }, (_, i) => i + 1)); expect(t.filter((x) => x.k2)).toHaveLength(45); const js = janelasFifa(ano); const em = t.filter((x) => js.some((j) => x.data >= j.ini && x.data <= j.fim)); expect(em.filter((x) => x.k1).length).toBeLessThanOrEqual(1); }
    expect(janelasFifa(2027).slice(0, 2).map((j) => [j.ini, j.fim])).toEqual([['2027-03-22', '2027-03-30'], ['2027-06-07', '2027-06-15']]);
  });
  it('convocado não é escalado, volta depois e nenhum clube fica sem goleiro', () => {
    const g = novo(11); while (!Object.values(g.jogadores).some((p) => p.sel)) anda(g, 1); const l = Object.values(g.jogadores).filter((p) => p.sel); expect(l.length).toBeGreaterThan(12); const por: Record<string, number> = {}; for (const p of l) { por[p.clube!] = (por[p.clube!] ?? 0) + 1; expect(disponivel(p)).toBe(false); const t = escalar(g, elenco(g, p.clube!), g.clubes[p.clube!].tat); expect([...t.xi, ...t.banco]).not.toContain(p.id); expect(g.jogadores[t.xi[0]].pos).toBe('GOL'); } expect(Math.max(...Object.values(por))).toBeLessThanOrEqual(4);
    const j = Object.fromEntries(l.map((p) => [p.id, p.st.j])); anda(g, 1); for (const p of l) if (!p.sel) expect(p.st.j).toBe(j[p.id]); anda(g, 2); expect(l.every((p) => !p.sel)).toBe(true); expect(l.filter((p) => p.nat === 'KOR' && (p.jsel ?? 0) > 0).length).toBeGreaterThan(5);
  }, 30000);
  it('Copa da Ásia tira só asiáticos', () => { const g = novo(2); const l = listaConvocados(g, { nome: 'x', ini: '2027-12-23', fim: '2028-01-21', asia: true }, '2028-01-02'); expect(l.length).toBeGreaterThan(3); expect(l.every(({ p, jovem }) => !jovem && ['KOR', 'JPN', 'AUS', 'UZB', 'JOR'].includes(p.nat))).toBe(true); });
});
it('save antigo recebe vestiário e segue até o ano seguinte', () => {
  const g = novo(4); anda(g, 9); delete g.vest; for (const p of Object.values(g.jogadores)) delete p.casa; for (const c of Object.values(g.clubes)) { delete c.treino; delete c.cap; } const h = migrar(JSON.parse(JSON.stringify(g)) as Game); expect(h.vest).toBeTruthy(); while (h.fase !== 'fim') anda(h, 1); virarTemporada(h); expect(h.ano).toBe(2028); expect(meuJogo(h) === undefined).toBe(false); expect(JSON.stringify(h).length).toBeLessThan(1.2e6);
}, 60000);
