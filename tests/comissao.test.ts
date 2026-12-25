import { describe, expect, it } from 'vitest';
import type { Game } from '../src/core/types';
import { concluirTurno, meuJogo, migrar, novoJogo, taticaPrevista, virarTemporada } from '../src/core/season';
import { candidatos, contratarStaff, demitirStaff, efeitoComissao, membro, multaStaff, nivelStaff, pedidaStaff, renovarStaff, rescisaoStaff } from '../src/core/comissao';
import { custoComissao, folha, folhaTotal, tetoFolha } from '../src/core/finance';
import { fezAnos, idade, lerNascimento, nascimento } from '../src/core/idade';
import { elenco } from '../src/core/lineup';
import { lerSub18, modeloSub18, lerElencos, modeloElencos } from '../src/mods/csv';
import { garotos } from '../src/core/lineup';
import { pedirMais } from '../src/core/transferencias';
import { timePrevisto } from '../src/ui/components/time';

const novo = (seed = 5, clube = 'daegu', o = {}) => novoJogo({ seed, nome: 'Teste', nat: 'BRA', face: 1, ano: 1985, clube, ...o });
const avanca = (g: Game, n: number) => { for (let i = 0; i < n && g.fase !== 'fim'; i++) { g.carreira.confianca = 70; concluirTurno(g); } };

describe('aniversários', () => {
  it('a idade muda no dia certo, inclusive em 29/02', () => {
    const p = { ano: 2000, face: 1, dn: '07-15' }; expect([idade(p, '2027-07-14'), idade(p, '2027-07-15')]).toEqual([26, 27]); expect(fezAnos(p, '2027-07-10', '2027-07-17')).toBe(true); expect(fezAnos(p, '2027-07-15', '2027-07-22')).toBe(false);
    const b = { ano: 2004, face: 1, dn: '02-29' }; expect([idade(b, '2027-02-28'), idade(b, '2027-03-01'), idade(b, '2028-02-28'), idade(b, '2028-02-29')]).toEqual([22, 23, 23, 24]);
  });
  it('lê as datas aceitas e recusa as impossíveis', () => { expect(lerNascimento('2001-04-09')).toEqual({ ano: 2001, dn: '04-09' }); expect(lerNascimento('09/04/2001')).toEqual({ ano: 2001, dn: '04-09' }); expect(lerNascimento('2001')?.ano).toBe(2001); expect(lerNascimento('2001-02-30')).toBeNull(); expect(lerNascimento('31/04/2001')).toBeNull(); });
  it('o CSV guarda a data completa', () => { const g = novo(); const p = elenco(g, 'seul')[3]; const q = lerElencos(modeloElencos(Object.values(g.jogadores))).elencos.seul.find((x) => x.nome === p.nome)!; expect(nascimento(q)).toBe(nascimento(p)); expect(q.contrato).toBe(p.contrato); });
});
describe('comissão técnica', () => {
  it('livre não custa multa; trocar paga a rescisão de quem sai', () => {
    const g = novo(); const c = g.clubes.daegu; c.caixa = 2e10; const { s } = candidatos(g, 'prep').find((x) => !x.de)!; const ant = membro(c, 'prep'); const resc = ant ? rescisaoStaff(g, ant) : 0; const cx = c.caixa;
    expect(contratarStaff(g, s.id, 1e6, 2).ok).toBe(false); expect(contratarStaff(g, s.id, pedidaStaff(g, s, null, 'daegu'), 2).ok).toBe(true); expect(membro(c, 'prep')?.id).toBe(s.id); expect(cx - c.caixa).toBeCloseTo(resc, 0); expect(g.staffMerc.some((x) => x.id === s.id)).toBe(false); expect(c.comissao.filter((x) => x.role === 'prep')).toHaveLength(1);
  });
  it('de outro clube paga multa ao antigo, que fica sem ele', () => {
    const g = novo(); const c = g.clubes.daegu; c.caixa = 5e10; let ok = false;
    for (const { s, de } of candidatos(g, 'gol').filter((x) => x.de)) { const m = multaStaff(g, s, de!, 'daegu'), a = membro(c, 'gol'), r = a ? rescisaoStaff(g, a) : 0, x = c.caixa, y = g.clubes[de!].caixa; if (!contratarStaff(g, s.id, pedidaStaff(g, s, de, 'daegu') * 1.3, 3).ok) continue; ok = true; expect(x - c.caixa).toBeCloseTo(m + r, 0); expect(g.clubes[de!].caixa - y).toBeCloseTo(m, 0); expect(membro(g.clubes[de!], 'gol')?.id).not.toBe(s.id); break; }
    expect(ok).toBe(true);
  });
  it('salário entra no orçamento e o teto barra a contratação', () => {
    const g = novo(); const c = g.clubes.daegu; expect(folhaTotal(g, 'daegu')).toBe(folha(g, 'daegu') + custoComissao(c)); for (const id of [...g.ligas.k1, ...g.ligas.k2]) expect(folhaTotal(g, id), id).toBeLessThanOrEqual(tetoFolha(g, id));
    c.teto = 0; c.caixa = 1e9; const { s } = candidatos(g, 'olh')[0]; const r = contratarStaff(g, s.id, 9e8, 1); expect(r.ok).toBe(false); expect(r.msg).toMatch(/orçamento/);
  });
  it('cargo vago piora o time; contrato vence em dezembro', () => {
    const g = novo(); const c = g.clubes.daegu; c.caixa = 2e10; const a = efeitoComissao(c); expect(demitirStaff(g, 'aux').ok).toBe(true); expect(nivelStaff(c, 'aux')).toBe(20); expect(efeitoComissao(c).rend).toBeLessThan(a.rend);
    const s = membro(c, 'med')!; s.contrato = g.ano; expect(renovarStaff(g, 'med', 2).ok).toBe(true); expect(s.contrato).toBe(g.ano + 2); const p = membro(c, 'prep')!; p.contrato = g.ano; avanca(g, 99); virarTemporada(g); expect(membro(c, 'prep')?.id).not.toBe(p.id); expect(membro(c, 'med')?.id).toBe(s.id);
  }, 60000);
});
describe('Sub-18 por CSV', () => {
  it('o modelo volta igual e os garotos jogam no clube certo', () => {
    const g0 = novo(); const r = lerSub18(modeloSub18(garotos(g0, 'daegu'))); expect(r.erros).toEqual([]); expect(r.total).toBe(garotos(g0, 'daegu').length);
    const m = lerSub18('time_id;nome;nacionalidade;nascimento;posicao;forca;potencial\ndaegu;Garoto Um;KOR;2010-05-06;ATA;45;80\nseul;Garoto Dois;KOR;2011-01-02;MC;44;78\nseul;Velho;KOR;2000-01-02;MC;44;78'); expect(m.erros.map((e) => e.linha)).toEqual([4]);
    const g = novo(5, 'daegu', { sub18: m.elencos }); const p = garotos(g, 'daegu').find((x) => x.nome === 'Garoto Um')!; expect([nascimento(p), p.pot]).toEqual(['2010-05-06', 80]); expect(garotos(g, 'daegu').length).toBeGreaterThanOrEqual(11);
    avanca(g, 99); expect(p.st.j).toBeGreaterThan(0); virarTemporada(g); expect(g.ano).toBe(2028);
  }, 60000);
});
describe('adversário e mercado', () => {
  it('a escalação espiada é a que entra em campo', () => {
    const g = novo(9); let n = 0; for (let i = 0; i < 60 && n < 8; i++) { const f = meuJogo(g); if (!f || f.lg === 'copa') { avanca(g, 1); continue; } const o = f.h === 'daegu' ? f.a : f.h; const t = taticaPrevista(g, o, 'daegu', f); expect(timePrevisto(g, o, f).xi).toEqual(t.xi); concluirTurno(g); expect(f.esc![f.h === o ? 0 : 1].xi).toEqual(t.xi); expect(f.est).toHaveLength(11); n++; } expect(n).toBe(8);
  });
  it('IA negocia todo ano sem repetir jogador nem esvaziar elenco', () => {
    const g = novo(6); avanca(g, 99); const l = g.feitos!.filter((n) => n.tipo === 'compra'); expect(l.length).toBeGreaterThan(25); expect(l.length).toBeLessThan(160); expect(new Set(l.map((n) => n.pid)).size).toBe(l.length); for (const n of l) expect(n.valor).toBeGreaterThan(0);
    for (const id of [...g.ligas.k1, ...g.ligas.k2]) if (id !== 'daegu') { const e = elenco(g, id); expect(e.length, id).toBeGreaterThanOrEqual(20); expect(e.length).toBeLessThanOrEqual(36); expect(e.filter((p) => p.pos === 'GOL').length).toBeGreaterThanOrEqual(2); }
  }, 60000);
  it('pedir mais respeita o limite do comprador', () => {
    const g = novo(); const p = elenco(g, 'daegu')[5]; const of = () => { g.ofertas = [{ id: 1, pid: p.id, de: 'seul', valor: 1e9, max: 1.2e9, ate: 9 }]; }; of(); expect(pedirMais(g, 1, 1.1e9).ok).toBe(true); expect(g.ofertas[0].valor).toBe(1.1e9); of(); expect(pedirMais(g, 1, 1.5e9).ok).toBe(false); expect(g.ofertas[0].valor).toBeLessThanOrEqual(1.2e9); of(); pedirMais(g, 1, 9e9); expect(g.ofertas).toHaveLength(0);
  });
  it('save antigo ganha contratos, tetos e segue jogando', () => { const g = JSON.parse(JSON.stringify(novo())) as Game; delete g.feitos; for (const c of Object.values(g.clubes)) { delete c.teto; for (const s of c.comissao) delete s.contrato; } for (const p of Object.values(g.jogadores)) delete p.dn; migrar(g); expect(g.clubes.daegu.comissao.every((s) => s.contrato! >= g.ano)).toBe(true); expect(g.clubes.seul.teto).toBeGreaterThan(0); avanca(g, 4); expect(g.turno).toBe(4); });
});
