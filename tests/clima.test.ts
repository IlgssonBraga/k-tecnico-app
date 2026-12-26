import { describe, expect, it } from 'vitest';
import { climaDe, type Tempo } from '../src/core/calendar';
import { chutesDe, explicar, lados } from '../src/core/analise';
import { concluirTurno, gramadoReal, meuJogo, novoJogo } from '../src/core/season';
import { elenco, escalar } from '../src/core/lineup';
import { Partida } from '../src/match/engine';

const novo = (seed = 7) => novoJogo({ seed, nome: 'Teste', nat: 'BRA', face: 1, ano: 1985, clube: 'daegu' });
const g0 = novo(), ids = g0.ligas.k1; for (const id of ids) g0.clubes[id].tat = escalar(g0, elenco(g0, id), g0.clubes[id].tat);
const jogo = (seed: number, tempo: Tempo = 'limpo') => { const h = ids[seed % ids.length], a = ids[(seed + 3) % ids.length]; return new Partida({ seed, times: [{ id: h, tat: g0.clubes[h].tat }, { id: a, tat: g0.clubes[a].tat }], jogadores: g0.jogadores, humano: null, var: true, tempo }); };

describe('clima', () => {
  it('neve só no inverno e começo da primavera; julho é o mês mais molhado', () => {
    const chuva: number[] = []; for (let m = 1; m <= 12; m++) { let c = 0; for (let k = 0; k < 600; k++) { const t = climaDe({ id: `j${k}`, lg: 'k1' }, `2027-${String(m).padStart(2, '0')}-15`).tempo; if (t === 'neve') expect([12, 1, 2, 3]).toContain(m); if (t === 'chuva' || t === 'temporal') c++; } chuva.push(c); }
    expect(Math.max(...chuva)).toBe(chuva[6]); expect(climaDe({ id: 'x', lg: 'k2' }, '2027-07-10')).toEqual(climaDe({ id: 'x', lg: 'k2' }, '2027-07-10'));
  });
  it('o gramado gasta com jogos, recupera na folga e nunca sai da escala', () => {
    const g = novo(); let subiu = false, desceu = false, antes = 0; for (let i = 0; i < 25; i++) { g.carreira.confianca = 70; concluirTurno(g); const u = g.clubes.daegu.est.uso ?? 0; if (u > antes) subiu = true; if (u < antes) desceu = true; antes = u; for (const c of Object.values(g.clubes)) { expect(c.est.uso ?? 0).toBeLessThanOrEqual(100); expect(gramadoReal(c.est)).toBeGreaterThanOrEqual(1); } } expect(subiu && desceu).toBe(true);
  }, 30000);
});
describe('análise', () => {
  it('chutes marcados como gol batem com o placar, inclusive com VAR', () => {
    let anulados = 0, gols = 0, xg = 0; for (let s = 1; s <= 120; s++) {
      const p = jogo(s, (['limpo', 'chuva', 'temporal', 'neve'] as const)[s % 4]), r = p.ateOFim(), l = chutesDe(p.analise()); for (const t of [0, 1]) expect([s, t, l.filter((c) => c.t === t && c.fim === 'gol').length]).toEqual([s, t, p.placar[t]]);
      expect(r.hs + r.as).toBe(p.placar[0] + p.placar[1]); expect(l.length).toBe(r.est![0] + r.est![1]); anulados += l.filter((c) => c.fim === 'anulado').length; gols += r.hs + r.as; xg += l.reduce((q, c) => q + c.xg, 0);
      const f = explicar(p.analise(), r.est, ['A', 'B']); expect(f.length).toBeGreaterThanOrEqual(2); expect(f.length).toBeLessThanOrEqual(4); expect(f.join(' ')).not.toMatch(/NaN|undefined/);
    } expect(anulados).toBeGreaterThan(0); expect(Math.abs(gols - xg) / gols).toBeLessThan(0.2);
  }, 120000);
  it('pedir a análise no meio não muda o resultado', () => { const a = jogo(33), b = jogo(33); for (let i = 0; i < 4000; i++) { a.passo(); b.passo(); if (i % 50 === 0) b.analise(); if (a.pausa) { a.retomar(); b.retomar(); } } const x = a.ateOFim(), y = b.ateOFim(); expect([y.hs, y.as, y.est, y.gols]).toEqual([x.hs, x.as, x.est, x.gols]); });
  it('lados somam 1 e só jogos do técnico guardam a análise', () => {
    const q = lados(jogo(4).analise().h[0]); expect(q.every((v) => v >= 0 && v <= 1)).toBe(true); const p = jogo(5); p.ateOFim(); const s = lados(p.analise().h[0]); expect(s[0] + s[1] + s[2]).toBeCloseTo(1);
    const g = novo(); while (!meuJogo(g)) concluirTurno(g); const f = meuJogo(g)!; for (const id of [f.h, f.a]) g.clubes[id].tat = escalar(g, elenco(g, id), g.clubes[id].tat); const m = new Partida({ seed: 2, times: [{ id: f.h, tat: g.clubes[f.h].tat }, { id: f.a, tat: g.clubes[f.a].tat }], jogadores: g.jogadores, humano: null }); concluirTurno(g, m.ateOFim()); expect(f.ana?.s.length).toBe(m.chutes.length); expect(JSON.stringify(f.ana).length).toBeLessThan(1800); expect(g.jogos.filter((x) => x.ana).length).toBe(1);
  });
});
