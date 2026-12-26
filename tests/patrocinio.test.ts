import { describe, expect, it } from 'vitest';
import { concluirTurno, migrar, novoJogo, virarTemporada } from '../src/core/season';
import { ACEITA, bloqueio, categoriaClube, garantirPatro, interessadas, negociar, proposta, rescindirPatro, SLOTS, soLiga1, TENTATIVAS, vencerPatro } from '../src/core/patrocinio';
import { MARCA, MARCAS } from '../src/data/sponsors';
import { FOCOS, focosDe, opcoesFoco, situacaoFoco } from '../src/core/foco';
import { acharJogador, timeJovem } from '../src/core/jovem';
import { espiarMenor, montarMenor } from '../src/core/clube';
import { K1, K2 } from '../src/data/clubs';
import type { ClubState, Game } from '../src/core/types';

const novo = (seed = 7, clube = 'daegu') => novoJogo({ seed, nome: 'Teste', nat: 'BRA', face: 1, ano: 1985, clube });
const ligas = (g: Game) => [...g.ligas.k1, ...g.ligas.k2].map((x) => g.clubes[x]);
const completo = (c: ClubState) => { expect(c.patro.map((p) => p.slot).sort(), c.id).toEqual([...SLOTS].sort()); const s = c.patro.filter((p) => p.marca).map((p) => MARCA[p.marca!].setor); expect(new Set(s).size, c.id).toBe(s.length); };

describe('patrocínio', () => {
  it('são 40 marcas, sem aposta, álcool, cigarro ou crédito', () => { expect(MARCAS).toHaveLength(40); expect(new Set(MARCAS.map((m) => m.id)).size).toBe(40); for (const m of MARCAS) expect(`${m.nome} ${m.setor}`).not.toMatch(/\bbet|aposta|cassino|soju|cerveja|makgeolli|cigarro|empr[ée]stimo|cripto/i); });
  it('ninguém fica sem parceiro e elite nunca está na Liga 2, ano após ano', () => {
    const g = novo(5, 'busan'); for (let a = 0; a < 6; a++) { for (const c of ligas(g)) { completo(c); for (const p of c.patro) if (p.marca) { const m = MARCA[p.marca]; if (c.lg === 'k2') expect(soLiga1(m), `${m.nome} em ${c.id}`).toBe(false); if (a === 0) expect(ACEITA[m.nivel]).toContain(categoriaClube(c)); } } while (g.fase !== 'fim') concluirTurno(g); virarTemporada(g); }
  }, 180000);
  it('aceita a própria oferta, contrapropõe e desiste após três pedidos', () => {
    const g = novo(); const [a, b] = interessadas(g, 'daegu', 'manga'); const o = proposta(g, 'daegu', 'manga', a); expect(negociar(g, 'manga', a.id, { ...o, anual: o.anual * 10 }).ok).toBe(false); const c = negociar(g, 'manga', a.id, { ...o, anual: Math.round(o.anual * 1.25) }); expect(c.ok).toBe(false); expect(c.contra).toBeTruthy(); expect(negociar(g, 'manga', a.id, c.contra!).ok).toBe(true); completo(g.clubes.daegu);
    expect(bloqueio(g, 'manga', b.id)).toBeTruthy(); g.clubes.daegu.caixa = 9e9; expect(rescindirPatro(g, 'manga').ok).toBe(true); expect(g.clubes.daegu.patro.find((p) => p.slot === 'manga')?.padrao).toBe(true); expect(interessadas(g, 'daegu', 'manga').map((m) => m.id)).not.toContain(a.id);
    for (let i = 0; i < TENTATIVAS; i++) negociar(g, 'manga', b.id, { anual: 9e10, bonus: 0, meta: 1, anos: 1 }); expect(negociar(g, 'manga', b.id, proposta(g, 'daegu', 'manga', b)).ok).toBe(false);
  });
  it('toda oferta inicial é aceitável e a elite recusa a Liga 2', () => { for (const cl of ['seul', 'daegu', 'busan', 'gimhae']) { const g = novo(3, cl); for (const s of SLOTS) { g.clubes[cl].patro = g.clubes[cl].patro.filter((p) => p.slot !== s); garantirPatro(g, g.clubes[cl]); const l = interessadas(g, cl, s); expect(l.length, `${cl} ${s}`).toBeGreaterThan(0); for (const m of l) { const h = JSON.parse(JSON.stringify(g)) as Game; expect(negociar(h, s, m.id, proposta(h, cl, s, m)).ok, `${cl} ${s} ${m.nome}`).toBe(true); } } } const g = novo(3, 'busan'); expect(negociar(g, 'manga', 'haneulsan', { anual: 1e7, bonus: 0, meta: 5, anos: 1 }).ok).toBe(false); });
  it('queda para a Liga 2 encerra contratos de elite', () => { const g = novo(3, 'seul'); const c = g.clubes.seul; c.patro = [{ marca: 'baram', nome: 'x', cor: '#000', slot: 'master', anual: 1, ate: 2099, meta: 1, bonus: 0 }]; c.lg = 'k2'; expect(vencerPatro(g, c).queda).toHaveLength(1); garantirPatro(g, c); completo(c); });
  it('save antigo recebe marcas novas com os mesmos valores', () => { const g = JSON.parse(JSON.stringify(novo())) as Game; (g as unknown as { patroOf: unknown[] }).patroOf = []; g.clubes.daegu.patro = [{ nome: 'Cerveja Haetae-ro', cor: '#c99700', slot: 'master', anual: 123, ate: 2028, meta: 5, bonus: 7 }]; migrar(g); const p = g.clubes.daegu.patro.find((x) => x.slot === 'master')!; expect([p.anual, p.ate, !!MARCA[p.marca!]]).toEqual([123, 2028, true]); completo(g.clubes.daegu); });
});
describe('focos', () => {
  it('variam entre clubes e anos, sem alvo impossível para a liga', () => { const todos = new Set<string>(); for (let a = 2027; a < 2033; a++) for (const [lg, l] of [['k1', K1], ['k2', K2]] as const) for (const f of Object.values(focosDe(l.map((c) => ({ id: c.id, f: c.forca })), lg, a))) { todos.add(f); expect(FOCOS[f].min[lg]).toBeDefined(); } expect(todos.size).toBe(Object.keys(FOCOS).length); });
  it('forte não escolhe alvo modesto; fraco tem várias opções', () => { const g = novo(); const f = (id: string) => opcoesFoco(g, id).map((x) => x.f); const forte = [...g.ligas.k1].sort((a, b) => f(a).length - f(b).length)[0]; expect(f(forte)).not.toContain('permanencia'); expect(f('gimhae').length).toBeGreaterThan(8); });
  it('todo foco é avaliado durante e no fim do ano', () => { const conta: Record<string, [number, number]> = {}; for (const s of [1, 2, 3]) { const g = novo(s); while (g.fase !== 'fim') concluirTurno(g); for (const c of ligas(g)) for (const f of Object.keys(FOCOS) as (keyof typeof FOCOS)[]) { if (FOCOS[f].min[c.lg] === undefined) continue; c.foco = f; const r = situacaoFoco(g, c.id, g.resumo!.sobem); (conta[f] ??= [0, 0])[r.ok ? 0 : 1]++; } } if (process.env.VER) process.stderr.write(JSON.stringify(conta) + '\n'); for (const [f, [a, b]] of Object.entries(conta)) { expect(a, f).toBeGreaterThan(0); expect(b, f).toBeGreaterThan(0); } }, 60000);
});
describe('fichas', () => {
  it('abre garoto de outro clube e time menor igual ao que entra em campo', () => { const g = novo(); const t = Object.keys(timeJovem(g, 'seul').P)[0]; expect(acharJogador(g, t)?.clube).toBe('seul'); const v = espiarMenor(g, 'guro').l.map((p) => p.nome); expect(v.length).toBeGreaterThan(15); montarMenor(g, 'guro'); expect(Object.values(g.jogadores).filter((p) => p.clube === 'guro').map((p) => p.nome)).toEqual(v); completo(g.clubes.guro); });
});
