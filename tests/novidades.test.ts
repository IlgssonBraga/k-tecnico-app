import { describe, expect, it } from 'vitest';
import { concluirTurno, jogosDoTurno, meuJogo, migrar, novoJogo, virarTemporada, contexto } from '../src/core/season';
import { devolver, emprestar, exercerOpcao, janelaAberta, mudarCamisa, pedirEmprestimo, promover, responderOferta } from '../src/core/market';
import { elenco, garotos } from '../src/core/lineup';
import { jogosFase, novaCopa, vencedor } from '../src/core/copa';
import { meuJovem, tabelaJovem, timeJovem } from '../src/core/jovem';
import { climaDe, datasCopa } from '../src/core/calendar';
import { folha } from '../src/core/finance';
import { curtoClube } from '../src/core/names';
import { Rng } from '../src/core/rng';
import { ovr } from '../src/core/players';
import type { Game } from '../src/core/types';

const novo = (seed = 7, clube = 'daegu') => novoJogo({ seed, nome: 'Teste', nat: 'BRA', face: 1, ano: 1985, clube });
const ate = (g: Game, data: string) => { while (g.fase === 'liga' && g.turnos[g.turno].data < data && g.carreira.clube) concluirTurno(g); };

describe('Copa', () => {
  it('usa as datas do padrão 2026-27', () => { const d = Object.fromEntries(datasCopa(2027)); expect([d[6], d[7], d[8]]).toEqual(['2027-05-19', '2027-05-26', '2027-06-05']); const e = Object.fromEntries(datasCopa(2026)); expect([e[1], e[2], e[3], e[4], e[5]]).toEqual(['2026-06-20', '2026-07-04', '2026-07-15', '2026-07-29', '2026-08-19']); });
  it('chave completa: 59 times, um jogo por fase, 4 da Liga 1 só nas oitavas', () => {
    const g = novo(); const c = novaCopa(g, new Rng(3)); expect([1, 2, 3, 4, 5].map((r) => jogosFase(c, r).length)).toEqual([4, 13, 14, 12, 8]); const l = c.jogos.flatMap((f) => [f.h, f.a]); const t = l.filter((x) => !x.startsWith('V:')); expect(new Set(t).size).toBe(59); expect(t).toHaveLength(59); expect(new Set(l).size).toBe(l.length);
    const oit = jogosFase(c, 5).flatMap((f) => [f.h, f.a]); expect(c.diretas).toHaveLength(4); for (const id of c.diretas) expect(oit).toContain(id);
  });
  it('a temporada fecha uma edição e deixa a seguinte nas quartas', () => {
    const g = novo(4, 'seul'); expect(g.copa?.ano).toBe(2026); while (g.fase !== 'fim') { const f = jogosDoTurno(g).find((x) => x.lg === 'copa'); if (f) expect(contexto(g, f).mata).toEqual({ saldo: 0 }); concluirTurno(g); }
    expect(g.copaHist?.[0].ano).toBe(2026); expect(g.copa?.ano).toBe(2027); expect(jogosFase(g.copa, 6).flatMap((f) => [f.h, f.a]).every((x) => !x.startsWith('V:'))).toBe(true); for (const f of g.copa!.jogos.filter((x) => x.ok)) expect(vencedor(f)).toBeTruthy();
    virarTemporada(g); while (!g.copa!.camp) concluirTurno(g); expect(g.copaHist?.[0].ano).toBe(2027);
  });
  it('ninguém joga duas vezes na mesma data', () => { const g = novo(8); while (g.fase !== 'fim') { const l = jogosDoTurno(g).flatMap((f) => [f.h, f.a]); expect(new Set(l).size).toBe(l.length); concluirTurno(g); } });
});
describe('empréstimos', () => {
  const alvo = (g: Game) => elenco(g, 'seul').sort((a, b) => ovr(b) - ovr(a))[18];
  it('pede, divide salário, compra na opção ou volta em dezembro', () => {
    const g = novo(); const p = alvo(g); g.clubes.daegu.caixa = 9e9; const f0 = folha(g, 'seul'); const r = pedirEmprestimo(g, p.id, { taxa: 2e9, opcao: true, pct: 0.5 }); expect(r.ok).toBe(true); expect([p.clube, p.emp?.dono]).toEqual(['daegu', 'seul']); expect(f0 - folha(g, 'seul')).toBeCloseTo(p.sal * 0.5, -1);
    const h = JSON.parse(JSON.stringify(g)) as Game; const q = h.jogadores[p.id]; h.clubes.daegu.caixa = 90e9; expect(exercerOpcao(h, q.id).ok).toBe(true); expect([q.clube, q.emp]).toEqual(['daegu', undefined]); while (g.fase !== 'fim') { g.carreira.confianca = 70; concluirTurno(g); } expect(g.carreira.clube).toBe('daegu'); virarTemporada(g); expect(g.jogadores[p.id]?.emp).toBeUndefined(); expect(g.jogadores[p.id]?.clube).not.toBe('daegu');
  });
  it('titular não sai e emprestado não é revendido', () => { const g = novo(); const t = elenco(g, 'seul').sort((a, b) => ovr(b) - ovr(a))[0]; expect(pedirEmprestimo(g, t.id, { taxa: 9e8, opcao: false, pct: 1 }).ok).toBe(false); const p = alvo(g); emprestar(g, p, 'daegu', 0, null, 1); expect(devolver(g, p.id).ok).toBe(true); expect(p.clube).toBe('seul'); });
  it('oferta de empréstimo aceita guarda o dono', () => { const g = novo(); const p = elenco(g, 'daegu')[10]; g.ofertas.push({ id: 999, pid: p.id, de: 'busan', valor: 1e7, ate: 9, emp: { opcao: 5e8, pct: 1 } }); expect(responderOferta(g, 999, true).ok).toBe(true); expect([p.clube, p.emp?.dono, p.emp?.opcao]).toEqual(['busan', 'daegu', 5e8]); });
});
describe('janela, camisa e contrato', () => {
  it('abre de janeiro a março e de 19/07 a 31/08', () => { const g = novo(); const dias: [string, boolean][] = []; while (g.fase === 'liga') { dias.push([g.turnos[g.turno].data.slice(5), janelaAberta(g)]); concluirTurno(g); } for (const [d, a] of dias) expect(a, d).toBe((d >= '01-01' && d <= '03-31') || (d >= '07-19' && d <= '08-31')); expect(dias[0][1]).toBe(true); });
  it('troca o número com quem já usa', () => { const g = novo(); const [a, b] = elenco(g, 'daegu'); const [na, nb] = [a.num, b.num]; mudarCamisa(g, a.id, nb); expect([a.num, b.num]).toEqual([nb, na]); expect(mudarCamisa(g, a.id, 0).ok).toBe(false); const l = elenco(g, 'daegu').map((p) => p.num); expect(new Set(l).size).toBe(l.length); });
  it('mostra Sem Contrato', () => expect(curtoClube(null)).toBe('Sem Contrato'));
});
describe('Sub-18', () => {
  it('29 clubes jogam liga e Copa de Verão até o fim', () => {
    const g = novo(12, 'pohang'); const j = g.jovem!; expect(Object.values(j.grupos).flat()).toHaveLength(29); ate(g, '2027-07-01'); expect(tabelaJovem(j, 'A').every((l) => l.j >= 8)).toBe(true); ate(g, '2027-12-01'); if (g.carreira.clube) { expect(j.copa).toBeTruthy(); expect(j.liga).toBeTruthy(); expect(j.grupos.S).toHaveLength(10); expect(j.jogos.every((f) => f.ok)).toBe(true); expect(garotos(g, 'pohang').some((p) => p.st.j > 5)).toBe(true); }
  });
  it('adversários são sempre os mesmos e o garoto promovido zera a ficha', () => { const g = novo(); const f = (() => { while (!meuJovem(g)) concluirTurno(g); return meuJovem(g)!; })(); const o = f.h === 'daegu' ? f.a : f.h; expect(timeJovem(g, o).tat.xi.filter(Boolean)).toHaveLength(11); expect(timeJovem(JSON.parse(JSON.stringify(g)), o).tat.xi).toEqual(timeJovem(g, o).tat.xi); concluirTurno(g); const p = garotos(g, 'daegu').find((x) => x.st.j > 0)!; promover(g, p.id); expect(p.st.j).toBe(0); expect(p.hist[0].jr).toBe(true); expect(p.num).toBeGreaterThan(0); });
});
describe('horário e saves antigos', () => {
  it('verão à noite, primavera à tarde', () => { for (const id of ['a', 'b', 'c', 'd', 'e']) { expect(climaDe({ id, lg: 'k1' }, '2027-07-10').noite).toBe(true); expect(climaDe({ id, lg: 'k1' }, '2027-04-10').noite).toBe(false); expect(climaDe({ id, lg: 'k1' }, '2027-04-14').hora).toBe('19:30'); } });
  it('save sem Copa e Sub-18 é completado e segue até o ano seguinte', () => {
    for (const parar of ['2027-03-20', '2027-06-01', '2027-08-10', '2027-10-20']) {
      const g = novo(31, 'busan'); ate(g, parar); const v = JSON.parse(JSON.stringify(g)) as Game; const hoje = v.turnos[v.turno].data; for (const k of ['copa', 'copaHist', 'jovem', 'diretas'] as const) delete v[k]; const at = v.turnos[v.turno]; v.turnos = v.turnos.filter((t) => t.k1 || t.k2 || t.po || t === at); for (const t of v.turnos) { delete t.copa; delete t.jr; } v.turno = v.turnos.indexOf(at); for (const p of garotos(v, 'busan').slice(6)) delete v.jogadores[p.id]; for (const c of Object.values(v.clubes)) delete c.foco;
      migrar(v); expect(v.turnos[v.turno].data).toBe(hoje); expect(v.clubes.seul.foco).toBe('liga'); let n = 0; while (v.fase !== 'fim' && n++ < 90) { const m = meuJogo(v); if (m) expect(v.clubes[m.h] && v.clubes[m.a]).toBeTruthy(); concluirTurno(v); } expect(v.fase).toBe('fim'); virarTemporada(v); expect(v.copa).toBeTruthy(); expect(v.jovem?.ano).toBe(2028);
    }
  }, 60000);
});
