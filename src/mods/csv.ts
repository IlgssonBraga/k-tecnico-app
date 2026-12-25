import type { AttrKey, Player, Pos } from '../core/types';
import { CLUBES, K1, K2 } from '../data/clubs';
import { NACOES } from '../data/nations';
import { Rng, clamp, hash } from '../core/rng';
import { ajustarPara, gerarAttrs, numerar, ovr, POSICOES, salarioDe, statsZero, valorDe } from '../core/players';
import { REGRAS } from '../data/rules';
import { lerNascimento, nascimento } from '../core/idade';

export interface ErroCsv { linha: number; msg: string }
export type JogadorMod = Omit<Player, 'clube'>;
export interface ClubeMod { nome?: string; curto?: string; sigla?: string; estadio?: string; cores?: [string, string, string] }
const MAX = 2_000_000;

/** Lê CSV com `,` `;` ou tab, aspas, BOM e quebras de linha de qualquer sistema. */
export function lerCsv(txt: string): string[][] {
  const s = txt.replace(/^\uFEFF/, ''); const l1 = s.split(/\r?\n/, 1)[0]; const sep = [';', ',', '\t'].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
  const out: string[][] = []; let c = '', lin: string[] = [], q = false;
  for (let i = 0; i < s.length; i++) { const h = s[i]; if (q) { if (h === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; } else if (h === '"' && c === '') q = true; else if (h === sep) { lin.push(c); c = ''; } else if (h === '\n' || h === '\r') { if (h === '\r' && s[i + 1] === '\n') i++; lin.push(c); out.push(lin); lin = []; c = ''; } else c += h; }
  if (c || lin.length) { lin.push(c); out.push(lin); } return out.filter((l) => l.some((x) => x.trim()));
}
const limpo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/[\s-]+/g, '_');
const texto = (s: string, n: number) => s.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, n);
const ALIAS: Record<string, string> = { id_time: 'time_id', time: 'time_id', clube: 'time_id', nac: 'nacionalidade', pais: 'nacionalidade', ano: 'nascimento', data_nascimento: 'nascimento', pos: 'posicao', camisa: 'numero', overall: 'forca', ovr: 'forca', pot: 'potencial' };
const POS_ALIAS: Record<string, Pos> = { GK: 'GOL', GOLEIRO: 'GOL', CB: 'ZAG', ZAGUEIRO: 'ZAG', RB: 'LD', RWB: 'LD', LB: 'LE', LWB: 'LE', DM: 'VOL', CDM: 'VOL', VOLANTE: 'VOL', CM: 'MC', MEIA: 'MC', AM: 'MEI', CAM: 'MEI', RW: 'PD', RM: 'PD', LW: 'PE', LM: 'PE', ST: 'ATA', CF: 'ATA', FW: 'ATA', ATACANTE: 'ATA' };
const NAC: Record<string, string> = {}; for (const n of Object.values(NACOES)) for (const k of [n.id, n.nome, n.gent]) NAC[limpo(k)] = n.id; Object.assign(NAC, { coreia: 'KOR', korea: 'KOR', brazil: 'BRA', japan: 'JPN', serbia: 'SRB', croatia: 'CRO', bosnia: 'BIH', hrv: 'CRO' });
function cabecalho(l: string[]) { return l.map((x) => { const k = limpo(x); return ALIAS[k] ?? k; }); }
const numero = (s: string | undefined) => { const t = (s ?? '').trim(); if (!t) return null; const v = Number(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t.replace(',', '.')); return Number.isFinite(v) ? v : NaN; };
const ATR: AttrKey[] = ['vel', 'res', 'fin', 'pas', 'dri', 'des', 'cab', 'gol', 'agr'];

/** Limites de cada arquivo: `elencos.csv` traz profissionais; `sub18.csv`, garotos da base. */
const MODO = {
  pro: { max: REGRAS.elenco.max as number, prefixo: 'm_', idade: [15, 47], forca: [20, 97], desc: 'O time' },
  sub18: { max: 30, prefixo: 'b_', idade: [14, REGRAS.jovem.idadeMax as number], forca: [15, 85], desc: 'O Sub-18' },
};
export const lerSub18 = (txt: string) => lerElencos(txt, 'sub18');
export function lerElencos(txt: string, modo: keyof typeof MODO = 'pro'): { elencos: Record<string, JogadorMod[]>; erros: ErroCsv[]; total: number } {
  const erros: ErroCsv[] = [], elencos: Record<string, JogadorMod[]> = {}; if (txt.length > MAX) return { elencos, erros: [{ linha: 0, msg: 'Arquivo grande demais (máximo de 2 MB).' }], total: 0 }; const l = lerCsv(txt); if (l.length < 2) return { elencos, erros: [{ linha: 1, msg: 'O arquivo está vazio ou só tem o cabeçalho.' }], total: 0 };
  const cab = cabecalho(l[0]); for (const c of ['time_id', 'nome', 'posicao', 'forca']) if (!cab.includes(c)) erros.push({ linha: 1, msg: `Falta a coluna obrigatória "${c}".` }); if (erros.length) return { elencos, erros, total: 0 };
  let total = 0; const M = MODO[modo], base = modo === 'sub18'; const ano = REGRAS.anoInicial; const ids = new Set<string>();
  l.slice(1).forEach((row, i) => {
    const linha = i + 2; const v = (k: string) => { const j = cab.indexOf(k); return j < 0 ? '' : (row[j] ?? '').trim(); }; const er = (msg: string) => { erros.push({ linha, msg }); };
    const time = limpo(v('time_id')); if (![...K1, ...K2].some((c) => c.id === time)) return er(`Time "${texto(v('time_id'), 30)}" não existe.`); const nome = texto(v('nome'), 40); if (!nome) return er('Jogador sem nome.');
    const pz = v('posicao').toUpperCase(); const pos = (POSICOES as string[]).includes(pz) ? (pz as Pos) : POS_ALIAS[pz]; if (!pos) return er(`Posição "${texto(v('posicao'), 12)}" inválida.`); const f = numero(v('forca')); if (f === null || Number.isNaN(f) || f < M.forca[0] || f > M.forca[1]) return er(`Força deve ficar entre ${M.forca[0]} e ${M.forca[1]}.`);
    const nz = v('nacionalidade'); const nat = nz ? NAC[limpo(nz)] : 'KOR'; if (!nat) return er(`Nacionalidade "${texto(nz, 20)}" não reconhecida.`); let nasc: { ano: number; dn?: string } = { ano: base ? ano - 17 : 2001 }; const ns = v('nascimento'); if (ns) { const m = lerNascimento(ns); if (!m) return er('Nascimento inválido (use AAAA-MM-DD ou DD/MM/AAAA).'); if (ano - m.ano < M.idade[0] || ano - m.ano > M.idade[1]) return er(base ? `Fora da idade do Sub-18: nascidos de ${ano - M.idade[1]} a ${ano - M.idade[0]}.` : `Ano de nascimento deve ficar entre ${ano - M.idade[1]} e ${ano - M.idade[0]}.`); nasc = m; }
    let ct: number | null = null; if (!base && v('contrato')) { const m = v('contrato').match(/20\d{2}/); if (!m || +m[0] < ano || +m[0] > ano + 8) return er(`Contrato deve terminar entre ${ano} e ${ano + 8}.`); ct = +m[0]; }
    if ((elencos[time]?.length ?? 0) >= M.max) return er(`${M.desc} já tem ${M.max} jogadores.`); const semente = hash(time + nome + pos); const r = new Rng(semente); const at = ajustarPara(gerarAttrs(r, pos, f), pos, f); for (const k of ATR) { const x = numero(v(k)); if (x !== null) { if (Number.isNaN(x)) return er(`Atributo "${k}" não é número.`); at[k] = clamp(Math.round(x), 5, 97); } }
    let id = M.prefixo + limpo(v('id') || `${time}_${nome}`).replace(/[^\p{L}\p{N}_]/gu, ''); while (ids.has(id)) id += 'b'; ids.add(id); const pe = v('pe').toUpperCase()[0];
    const p: Player = { id, nome, nat, ano: nasc.ano, ...(nasc.dn ? { dn: nasc.dn } : {}), pos, pe: pe === 'E' || pe === 'L' ? 'E' : pe === 'A' ? 'A' : 'D', num: clamp(Math.round(numero(v('numero')) || 0), 0, 99), at, pot: 0, sal: 0, valor: 0, contrato: ct ?? ano + (base ? 2 : r.int(0, 3)), face: semente, clube: time, ...(base ? { base: true } : {}), cond: 100, moral: 70, lesao: 0, susp: 0, amarelos: 0, st: statsZero(), hist: [] };
    const o = ovr(p); p.pot = clamp(Math.round(numero(v('potencial')) || o + Math.max(0, 25 - (ano - nasc.ano)) * (base ? 1.7 : 1.2)), o, 97); p.sal = base ? 5e6 : numero(v('salario')) || salarioDe(o); p.valor = numero(v('valor')) || valorDe(p, `${ano}-01-01`); (elencos[time] ??= []).push(p); total++;
  });
  for (const t of Object.values(elencos)) numerar(t as Player[]); return { elencos, erros, total };
}
const esc = (s: string | number) => { const t = String(s); return /[";,\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
/** Modelo preenchido com os elencos fictícios atuais. */
export function modeloElencos(l: Player[]): string {
  const cab = ['time_id', 'nome', 'nacionalidade', 'nascimento', 'posicao', 'pe', 'numero', 'forca', 'potencial', 'salario', 'valor', 'contrato']; const ordem = [...K1, ...K2].map((c) => c.id);
  return '\uFEFF' + [cab.join(';'), ...l.filter((p) => p.clube && !p.base).sort((a, b) => ordem.indexOf(a.clube!) - ordem.indexOf(b.clube!) || POSICOES.indexOf(a.pos) - POSICOES.indexOf(b.pos)).map((p) => [p.clube!, p.nome, p.nat, nascimento(p), p.pos, p.pe, p.num, ovr(p), p.pot, p.sal, p.valor, p.contrato].map(esc).join(';'))].join('\r\n');
}
/** Modelo do Sub-18: os garotos fictícios dos 29 clubes. */
export function modeloSub18(l: Player[]): string {
  const ordem = [...K1, ...K2].map((c) => c.id); return '\uFEFF' + ['time_id;nome;nacionalidade;nascimento;posicao;pe;numero;forca;potencial', ...[...l].sort((a, b) => ordem.indexOf(a.clube!) - ordem.indexOf(b.clube!) || POSICOES.indexOf(a.pos) - POSICOES.indexOf(b.pos)).map((p) => [p.clube!, p.nome, p.nat, nascimento(p), p.pos, p.pe, p.num, ovr(p), p.pot].map(esc).join(';'))].join('\r\n');
}
export function lerTimes(txt: string): { clubes: Record<string, ClubeMod>; erros: ErroCsv[]; total: number } {
  const clubes: Record<string, ClubeMod> = {}, erros: ErroCsv[] = []; const l = txt.length > MAX ? [] : lerCsv(txt); if (l.length < 2) return { clubes, erros: [{ linha: 1, msg: 'O arquivo está vazio, é grande demais ou só tem o cabeçalho.' }], total: 0 }; const cab = cabecalho(l[0]); if (!cab.includes('time_id')) return { clubes, erros: [{ linha: 1, msg: 'Falta a coluna obrigatória "time_id".' }], total: 0 };
  l.slice(1).forEach((row, i) => {
    const v = (k: string) => { const j = cab.indexOf(k); return j < 0 ? '' : (row[j] ?? '').trim(); }; const id = limpo(v('time_id')); if (!CLUBES[id]) { erros.push({ linha: i + 2, msg: `Time "${texto(v('time_id'), 30)}" não existe.` }); return; } const c: ClubeMod = {}; if (v('nome')) c.nome = texto(v('nome'), 32); if (v('nome_curto')) c.curto = texto(v('nome_curto'), 20); if (v('sigla')) c.sigla = texto(v('sigla'), 4).toUpperCase(); if (v('estadio')) c.estadio = texto(v('estadio'), 36);
    const cs = ['cor1', 'cor2', 'cor3'].map(v); if (cs.some(Boolean)) { const n = cs.map((x, k) => (x ? (/^#?[0-9a-f]{6}$/i.test(x) ? '#' + x.replace('#', '') : null) : CLUBES[id].cores[k])); if (n.includes(null)) { erros.push({ linha: i + 2, msg: 'Cor inválida: use o formato #RRGGBB.' }); return; } c.cores = n as [string, string, string]; } clubes[id] = c;
  }); return { clubes, erros, total: Object.keys(clubes).length };
}
export const modeloTimes = () => '\uFEFF' + ['time_id;nome;nome_curto;sigla;cor1;cor2;cor3;estadio', ...Object.values(CLUBES).map((c) => [c.id, c.nome, c.curto, c.sigla, ...c.cores, c.estadio].map(esc).join(';'))].join('\r\n');
