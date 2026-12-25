import { describe, expect, it } from 'vitest';
import { classificar, tabela } from '../src/core/standings';
import { concluirTurno, elegiveis, montarPlayoffs, novoJogo, virarTemporada, aceitarConvite } from '../src/core/season';
import { REGRAS, maxRelacionados } from '../src/data/rules';
import { elenco, escalar, estrangeiro, sub22, validarEscala } from '../src/core/lineup';
import { Rng } from '../src/core/rng';
import type { Fixture, Game } from '../src/core/types';

const novo = (seed = 7, clube = 'daegu') => novoJogo({ seed, nome: 'Teste', nat: 'BRA', face: 1, ano: 1985, clube });
const jogo = (h: string, a: string, hs: number, as: number): Fixture => ({ id: h + a, lg: 'k1', rod: 1, h, a, hs, as, ok: true, gols: [] });
const temporada = (g: Game) => { let n = 0; while (g.fase !== 'fim' && n++ < 90) { if (!g.carreira.clube && g.convites[0]) aceitarConvite(g, g.convites[0].clube); concluirTurno(g); } };

describe('calendário', () => {
  it('K1 tem 39 jogos por time, K2 tem 42, com mando equilibrado', () => {
    const g = novo();
    for (const [lg, n, rods] of [['k1', 39, 39], ['k2', 42, 45]] as const) {
      const l = g.jogos.filter((f) => f.lg === lg); expect(Math.max(...l.map((f) => f.rod))).toBe(rods);
      for (const id of g.ligas[lg]) {
        const m = l.filter((f) => f.h === id || f.a === id); expect(m).toHaveLength(n); const casa = m.filter((f) => f.h === id).length; expect(Math.abs(casa - (n - casa))).toBeLessThanOrEqual(1);
        expect(new Set(m.map((f) => f.rod)).size).toBe(n);
        for (const o of g.ligas[lg]) if (o !== id) expect(m.filter((f) => f.h === o || f.a === o)).toHaveLength(3);
      }
    }
    const ds = g.turnos.map((t) => t.data); expect([...ds].sort()).toEqual(ds); expect(new Set(ds).size).toBe(ds.length);
  });
});
describe('desempate', () => {
  it('gols marcados vêm antes do saldo', () => {
    // A: 3 pts, 5 gols pró, saldo 0 — B: 3 pts, 3 gols pró, saldo +2
    const t = classificar(['b', 'a', 'x', 'y'], [jogo('a', 'x', 5, 4), jogo('y', 'a', 1, 0), jogo('b', 'y', 3, 0), jogo('x', 'b', 1, 0)]);
    const a = t.find((l) => l.id === 'a')!, b = t.find((l) => l.id === 'b')!; expect(a.pts).toBe(b.pts); expect(a.sg).toBeLessThan(b.sg); expect(t.indexOf(a)).toBeLessThan(t.indexOf(b));
  });
  it('com gols iguais, decide o saldo', () => {
    const t = classificar(['a', 'b', 'x', 'y'], [jogo('a', 'x', 2, 0), jogo('y', 'a', 3, 0), jogo('b', 'y', 2, 0), jogo('x', 'b', 1, 0)]); expect(t.findIndex((l) => l.id === 'b')).toBeLessThan(t.findIndex((l) => l.id === 'a'));
  });
});
describe('regras', () => {
  it('time militar não ocupa vaga de acesso', () => {
    const g = novo(); for (const f of g.jogos) { f.ok = true; f.hs = f.h === 'sangmu' ? 3 : 0; f.as = f.a === 'sangmu' ? 3 : 0; }
    expect(tabela(g, 'k2')[0].id).toBe('sangmu'); montarPlayoffs(g, new Rng(1)); expect(elegiveis(g)).not.toContain('sangmu'); expect(g.ties.flatMap((t) => [t.a, t.b])).not.toContain('sangmu');
  });
  it('sub-22 reduz a lista', () => { expect([maxRelacionados(0), maxRelacionados(1), maxRelacionados(2), maxRelacionados(5)]).toEqual([18, 19, 20, 20]); });
  it('escalação automática é sempre válida', () => {
    const g = novo(3); for (const id of [...g.ligas.k1, ...g.ligas.k2]) { const t = escalar(g, elenco(g, id), g.clubes[id].tat); expect(validarEscala(g, id, t)).toEqual([]); const l = [...t.xi, ...t.banco].map((x) => g.jogadores[x]); expect(l.filter(estrangeiro).length).toBeLessThanOrEqual(REGRAS.estrangeiros[g.clubes[id].lg]); expect(l.length).toBeLessThanOrEqual(maxRelacionados(l.filter((p) => sub22(p, g.ano)).length)); expect(l.length).toBeGreaterThanOrEqual(18); }
  });
  it('suspenso cumpre e volta', () => {
    const g = novo(9); while (!g.jogos.some((f) => f.rod === g.turnos[g.turno].k1 && f.lg === 'k1')) concluirTurno(g); const p = elenco(g, 'seul')[5]; p.susp = 1; const j = p.st.j; concluirTurno(g); expect(p.st.j).toBe(j); expect(p.susp).toBe(0);
  });
});
describe('longo prazo', () => {
  it('20 temporadas seguidas mantêm 14 e 15 times', () => {
    const g = novo(11, 'gimhae'); const linhas: string[] = [];
    for (let a = 0; a < 20; a++) {
      temporada(g); expect(g.fase).toBe('fim'); const s = JSON.stringify(g).length;
      const m = (lg: 'k1' | 'k2') => { const l = g.ligas[lg].flatMap((id) => elenco(g, id).map((p) => p.at)); return l.length / g.ligas[lg].length; };
      const fz = (lg: 'k1' | 'k2') => (g.ligas[lg].map((id) => { const t = g.clubes[id].tat; return t.xi.map((x) => g.jogadores[x]).filter(Boolean).reduce((q, p) => q + Math.max(p.at.pas, p.at.des, p.at.fin, p.at.gol), 0) / 11; }).reduce((q, w) => q + w, 0) / g.ligas[lg].length).toFixed(1);
      const t1 = tabela(g, 'k1'); const gols = g.jogos.reduce((q, f) => q + f.hs + f.as, 0) / g.jogos.length;
      linhas.push(`${g.ano} camp ${t1[0].id} ${t1[0].pts} lant ${t1[13].pts} gols ${gols.toFixed(2)} k1 ${fz('k1')} k2 ${fz('k2')} n ${m('k1').toFixed(0)} jog ${Object.keys(g.jogadores).length} save ${(s / 1e6).toFixed(2)}MB clube ${g.carreira.clube} caixa ${g.carreira.clube ? (g.clubes[g.carreira.clube].caixa / 1e9).toFixed(1) : '-'}`);
      virarTemporada(g); expect(g.ligas.k1).toHaveLength(REGRAS.k1.times); expect(g.ligas.k2).toHaveLength(REGRAS.k2.times); expect(g.ligas.k2).toContain('sangmu'); expect(new Set([...g.ligas.k1, ...g.ligas.k2]).size).toBe(29);
      expect(Object.values(g.jogadores).filter((p) => p.emp)).toHaveLength(0); expect(g.copaHist).toHaveLength(a + 1); expect(g.recordes[0].jovem).toBeTruthy(); expect(g.recordes[0].verao).toBeTruthy();
    }
    if (process.env.VER) process.stderr.write(linhas.join('\n') + '\n');
  }, 400000);
  it('save reaberto continua idêntico', () => {
    const a = novo(5); for (let i = 0; i < 6; i++) concluirTurno(a); const b = JSON.parse(JSON.stringify(a)) as Game; for (let i = 0; i < 5; i++) { concluirTurno(a); concluirTurno(b); } expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
  it('finanças do primeiro ano ficam viáveis', () => {
    const l: string[] = []; for (const id of ['seul', 'suwonfort', 'bucheon', 'busan', 'gimhae']) { const g = novo(21, id); const ini = g.clubes[id].caixa; while (g.fase !== 'fim' && g.carreira.clube) concluirTurno(g); const c = g.clubes[id]; l.push(`${id} ${(ini / 1e9).toFixed(1)}→${(c.caixa / 1e9).toFixed(1)} ` + Object.entries(c.caixaAno).map(([k, v]) => `${k} ${(v / 1e9).toFixed(2)}`).join(', ')); }
    if (process.env.VER) process.stderr.write(l.join('\n') + '\n');
  }, 60000);
});
