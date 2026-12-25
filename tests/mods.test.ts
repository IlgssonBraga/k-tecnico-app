import { describe, expect, it } from 'vitest';
import { lerCsv, lerElencos, lerTimes, modeloElencos, modeloTimes } from '../src/mods/csv';
import { chaveImagem, imagemValida } from '../src/mods/images';
import { novoJogo } from '../src/core/season';
import { elenco, escalar, validarEscala } from '../src/core/lineup';
import { ovr } from '../src/core/players';
const CAB = 'time_id;nome;nacionalidade;nascimento;posicao;forca';
describe('CSV', () => {
  it('aceita vírgula, ponto e vírgula, aspas, BOM e CRLF', () => { expect(lerCsv('\uFEFFa;b\r\n"x;1";"d""q"\r\n')).toEqual([['a', 'b'], ['x;1', 'd"q']]); expect(lerCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]); });
  it('lê acentos e hangul e fixa a força pedida', () => { const r = lerElencos(`${CAB}\nulsan;김철수;Coreia do Sul;2001-04-01;ATA;77\nulsan;José Ávila;Brasil;1998;goleiro;70`); expect(r.erros).toEqual([]); const [a, b] = r.elencos.ulsan; expect(a.nome).toBe('김철수'); expect(b.pos).toBe('GOL'); expect(Math.abs(ovr({ ...a, clube: 'ulsan' }) - 77)).toBeLessThanOrEqual(1); });
  it('aponta a linha de cada erro', () => { const r = lerElencos(`${CAB}\nxyz;A;KOR;2000;ATA;70\nseul;B;Marte;2000;ATA;70\nseul;C;KOR;2000;ATA;200\nseul;D;KOR;1900;ATA;70\nseul;OK;KOR;2000;ATA;70`); expect(r.erros.map((e) => e.linha)).toEqual([2, 3, 4, 5]); expect(r.total).toBe(1); expect(lerElencos('nome\nx').erros[0].msg).toMatch(/obrigatória/); });
  it('modelos exportados voltam sem erros', () => { const g = novoJogo({ seed: 1, nome: 'x', nat: 'KOR', face: 1, ano: 1980, clube: 'seul' }); const r = lerElencos(modeloElencos(Object.values(g.jogadores))); expect(r.erros).toEqual([]); expect(Object.keys(r.elencos)).toHaveLength(29); const p = elenco(g, 'seul')[0]; const q = r.elencos.seul.find((x) => x.nome === p.nome)!; expect([q.sal, q.valor, q.pot, q.num]).toEqual([p.sal, p.valor, p.pot, p.num]); expect(lerTimes(modeloTimes()).erros).toEqual([]); });
  it('elenco curto é completado e joga', () => { const m = lerElencos(`${CAB}\ndaegu;Craque;BRA;1999;ATA;90`); const g = novoJogo({ seed: 2, nome: 'x', nat: 'KOR', face: 1, ano: 1980, clube: 'daegu', elencos: m.elencos }); const l = elenco(g, 'daegu'); expect(l.length).toBeGreaterThanOrEqual(23); expect(l.every((p) => p.num > 0)).toBe(true); expect(new Set(l.map((p) => p.num)).size).toBe(l.length); const t = escalar(g, l, g.clubes.daegu.tat); expect(validarEscala(g, 'daegu', t)).toEqual([]); const i = t.xi.findIndex((x) => g.jogadores[x].nome === 'Craque'); expect(i).toBeGreaterThan(7); });
  it('neutraliza marcação e cores inválidas', () => { expect(lerTimes('time_id;nome\nseul;<img src=x>').clubes.seul.nome).not.toMatch(/[<>]/); expect(lerTimes('time_id;cor1\nseul;red"onload').erros).toHaveLength(1); expect(imagemValida('data:image/svg+xml;base64,AAAA')).toBe(false); expect(imagemValida('javascript:alert(1)')).toBe(false); });
  it('nomes de imagem', () => { expect([chaveImagem('ulsan.png'), chaveImagem('K1.PNG'), chaveImagem('jogador_p12.png'), chaveImagem('foto.png')]).toEqual(['ulsan', 'k1', 'jogador_p12', null]); });
});
