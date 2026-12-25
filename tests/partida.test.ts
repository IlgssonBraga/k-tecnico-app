import { describe, expect, it } from 'vitest';
import { novoJogo } from '../src/core/season';
import { elenco, escalar, forcaTime } from '../src/core/lineup';
import { Partida } from '../src/match/engine';
import { quickSim } from '../src/match/quickSim';
import { Rng } from '../src/core/rng';

const g = novoJogo({ seed: 5, nome: 'T', nat: 'BRA', face: 1, ano: 1980, clube: 'daegu' }); for (const id of g.ligas.k1) g.clubes[id].tat = escalar(g, elenco(g, id), g.clubes[id].tat);
const cria = (seed: number, h: string, a: string, humano: 0 | 1 | null = null, mata: { saldo: number } | null = null) => new Partida({ seed, times: [{ id: h, tat: g.clubes[h].tat }, { id: a, tat: g.clubes[a].tat }], jogadores: g.jogadores, humano, mata });
const ate = (p: Partida, x: string) => { let n = 0; while (p.pausa !== x && n++ < 60000) { if (p.pausa) p.retomar(); else p.passo(); } expect(p.pausa).toBe(x); };

describe('motor 2D', () => {
  it('mesma seed, mesmo jogo', () => { expect(cria(42, 'seul', 'daegu').ateOFim()).toEqual(cria(42, 'seul', 'daegu').ateOFim()); });
  it('5 trocas em no máximo 3 paradas; intervalo não gasta parada', () => {
    const semTroca = [3, 4, 5, 6, 7, 8, 9, 10].find((s) => { const q = cria(s, 'seul', 'daegu', 0); ate(q, 'hidratacao'); return !q.T[0].usados; })!; const p = cria(semTroca, 'seul', 'daegu', 0); const T = p.T[0]; const troca = () => { const s = T.ag.find((a) => !a.gk && a.entrou === 0 && !T.pend.some((x) => x.sai === a.p.id))!; const e = T.banco.find((x) => g.jogadores[x].pos !== 'GOL' && !T.pend.some((y) => y.entra === x))!; return p.pedirSub(0, s.p.id, e); };
    ate(p, 'hidratacao'); expect(troca()).toBeNull(); expect(troca()).toBeNull(); expect([T.usados, T.paradas]).toEqual([2, 1]); p.retomar();
    ate(p, 'intervalo'); const u = T.usados, pr = T.paradas; expect(troca()).toBeNull(); expect([T.usados, T.paradas]).toEqual([u + 1, pr]); p.retomar();
    while (!p.pausa && T.usados < 4) { if (!T.pend.length) troca(); p.passo(); } expect(T.paradas).toBeLessThanOrEqual(3); while (!p.pausa && T.usados < 5) { if (!T.pend.length) troca(); p.passo(); } expect(troca()).toMatch(/5 substituições/);
  });
  it('sem paradas restantes a troca é recusada', () => { const p = cria(4, 'seul', 'daegu', 0); p.T[0].paradas = 3; expect(p.pedirSub(0, p.T[0].ag[3].p.id, p.T[0].banco[1])).toMatch(/3 paradas/); });
  it('hidratação acontece uma vez em cada tempo', () => { for (let s = 1; s < 12; s++) { const p = cria(s, 'ulsan', 'jeju'); p.ateOFim(); const h = p.evs.filter((e) => e.txt.includes('hidratação')); expect(h).toHaveLength(2); expect(h[0].m).toBeGreaterThanOrEqual(22); expect(h[0].m).toBeLessThanOrEqual(26); } });
  it('mata-mata sempre tem vencedor', () => { for (let s = 1; s < 25; s++) { const p = cria(s, 'jeju', 'incheon', null, { saldo: 0 }); const r = p.ateOFim(); expect(r.hs !== r.as || (r.pens && r.pens[0] !== r.pens[1])).toBeTruthy(); } });
  it('VAR revisa lances, o placar bate com os gols e a média continua na faixa', () => {
    let gols = 0, rev = 0, anul = 0, muda = 0; const N = 200; const l = g.jogos.filter((f) => f.lg === 'k1');
    for (let i = 0; i < N; i++) { const f = l[i]; const p = new Partida({ seed: i + 1, times: [{ id: f.h, tat: g.clubes[f.h].tat }, { id: f.a, tat: g.clubes[f.a].tat }], jogadores: g.jogadores, humano: null, var: true, temp: 27 }); const x = p.ateOFim(); gols += x.hs + x.as; rev += p.revisoes; anul += p.evs.filter((e) => e.txt.startsWith('GOL ANULADO')).length; muda += p.evs.filter((e) => e.tipo === 'var' && /ANULADO|CANCELADO|volta atrás/.test(e.txt)).length; expect(x.gols).toHaveLength(x.hs + x.as); expect(p.revisao).toBeNull(); }
    process.stderr.write(`VAR: gols ${gols / N} revisões ${rev / N} gols anulados ${anul} decisões mudadas ${muda} em ${N}\n`); expect(gols / N).toBeGreaterThan(2.1); expect(gols / N).toBeLessThan(3); expect(anul).toBeGreaterThan(5); expect(rev / N).toBeLessThan(1.5); expect(rev / N).toBeGreaterThan(0.3);
  }, 120000);
  it('200 partidas ficam dentro das metas e perto do simulador rápido', () => {
    let gols = 0, faltas = 0, am = 0, q = 0, qa = 0, fav = 0, nf = 0; const N = 200; const l = g.jogos.filter((f) => f.lg === 'k1'); const r = new Rng(9);
    for (let i = 0; i < N; i++) { const f = l[i]; const x = cria(i + 1, f.h, f.a).ateOFim(); gols += x.hs + x.as; faltas += x.faltas[0] + x.faltas[1]; am += x.cartoes.filter((c) => !c.v).length; const y = quickSim(r, g.clubes[f.h].tat, g.clubes[f.a].tat, g.jogadores); q += y.hs + y.as; qa += y.cartoes.filter((c) => !c.v).length; const d = forcaTime(g, f.h) - forcaTime(g, f.a); if (Math.abs(d) > 5) { nf++; if (Math.sign(x.hs - x.as) === Math.sign(d)) fav++; } }
    process.stderr.write(`gols ${gols / N} faltas ${faltas / N} amarelos ${am / N} | rápido: gols ${q / N} amarelos ${qa / N} | favorito vence ${(fav / nf).toFixed(2)}\n`);
    expect(gols / N).toBeGreaterThan(2.2); expect(gols / N).toBeLessThan(3); expect(faltas / N).toBeGreaterThan(20); expect(faltas / N).toBeLessThan(28); expect(am / N).toBeGreaterThan(3); expect(am / N).toBeLessThan(5); expect(Math.abs(gols - q) / N).toBeLessThan(0.5); expect(Math.abs(am - qa) / N).toBeLessThan(0.8); expect(fav / nf).toBeGreaterThan(0.45);
  }, 120000);
});
