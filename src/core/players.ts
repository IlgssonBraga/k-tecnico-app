import type { AttrKey, Attrs, Coach, Game, Player, Pos, Staff, StaffRole } from './types';
import { Rng, clamp } from './rng';
import { gerarNome, sortearNacao } from '../data/nations';
import { adaptacao } from '../data/formations';
import { idadeExata } from './idade';

export const POSICOES: Pos[] = ['GOL', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'];
export const ATTR_NOMES: Record<AttrKey, string> = { vel: 'Velocidade', res: 'Resistência', fin: 'Finalização', pas: 'Passe', dri: 'Drible', des: 'Desarme', cab: 'Cabeceio', gol: 'Goleiro', agr: 'Garra' };
export const PESOS: Record<Pos, Partial<Attrs>> = {
  GOL: { gol: 9, pas: 1 }, ZAG: { des: 5, cab: 3, pas: 1, vel: 1, res: 1 },
  LD: { des: 3, vel: 3, pas: 2, res: 2, dri: 1 }, LE: { des: 3, vel: 3, pas: 2, res: 2, dri: 1 },
  VOL: { des: 4, pas: 3, res: 2, cab: 1 }, MC: { pas: 4, dri: 2, des: 2, res: 2, fin: 1 },
  MEI: { pas: 4, dri: 3, fin: 2, vel: 1 }, PD: { vel: 3, dri: 4, fin: 2, pas: 2 }, PE: { vel: 3, dri: 4, fin: 2, pas: 2 },
  ATA: { fin: 5, cab: 2, dri: 2, vel: 2 },
};
export function forca(at: Attrs, pos: Pos): number {
  let s = 0, w = 0;
  for (const [k, p] of Object.entries(PESOS[pos]) as [AttrKey, number][]) { s += at[k] * p; w += p; }
  return s / w;
}
export const ovr = (p: Player) => Math.round(forca(p.at, p.pos));
/** Força na posição pedida, com penalidade por improviso. */
export const ovrEm = (p: Player, pos: Pos) => forca(p.at, pos) * 0.5 * adaptacao(p.pos, pos) + forca(p.at, p.pos) * 0.5 * adaptacao(p.pos, pos);

export const salarioDe = (o: number) => Math.round((40e6 * Math.exp((o - 50) / 9.6)) / 1e6) * 1e6;
/** Curva de idade do valor de mercado: pontos [idade, peso], ligados por retas. */
const CURVA: [number, number][] = [[16, 1.5], [21, 1.5], [24.5, 1.35], [28, 1.1], [30, 0.85], [32, 0.52], [34, 0.28], [36, 0.18]];
export function valorDe(p: Player, data: string): number {
  const id = idadeExata(p, data), o = ovr(p); const k = CURVA.findIndex(([a]) => a >= id);
  const idade = k < 0 ? 0.18 : k === 0 ? 1.5 : CURVA[k - 1][1] + ((CURVA[k][1] - CURVA[k - 1][1]) * (id - CURVA[k - 1][0])) / (CURVA[k][0] - CURVA[k - 1][0]);
  const v = salarioDe(o) * 2.6 * idade * (1 + Math.max(0, p.pot - o) * 0.05) * (1 + Math.min(20, p.jsel ?? 0) * 0.008);
  return Math.max(10e6, Math.round(v / 1e7) * 1e7);
}

export function gerarAttrs(r: Rng, pos: Pos, alvo: number): Attrs {
  const w = PESOS[pos]; const at = {} as Attrs;
  for (const k of ['vel', 'res', 'fin', 'pas', 'dri', 'des', 'cab', 'gol', 'agr'] as AttrKey[]) {
    const peso = w[k] ?? 0;
    at[k] = k === 'gol' ? (pos === 'GOL' ? alvo + r.gauss(0, 3) : r.int(8, 22))
      : k === 'agr' ? r.gauss(58, 14)
        : pos === 'GOL' && !peso ? r.gauss(36, 8)
          : alvo - 13 + Math.min(peso, 5) * 3 + r.gauss(0, 5);
  }
  return ajustarPara(at, pos, alvo);
}
/** Desloca os atributos relevantes até a força pedida. */
export function ajustarPara(at: Attrs, pos: Pos, alvo: number): Attrs {
  for (let i = 0; i < 4; i++) {
    const d = alvo - forca(at, pos);
    for (const k of Object.keys(PESOS[pos]) as AttrKey[]) at[k] = clamp(at[k] + d, 10, 97);
  }
  for (const k of Object.keys(at) as AttrKey[]) at[k] = Math.round(clamp(at[k], 5, 97));
  return at;
}

export const statsZero = () => ({ j: 0, g: 0, a: 0, ca: 0, cv: 0, nota: 0 });

export function novoJogador(g: Pick<Game, 'prox'>, r: Rng, o: { pos: Pos; nat: string; idade: number; alvo: number; clube: string | null; ano: number; pot?: number }): Player {
  const at = gerarAttrs(r, o.pos, clamp(o.alvo, 30, 94));
  const p: Player = {
    id: 'p' + g.prox++, nome: gerarNome(r, o.nat), nat: o.nat, ano: o.ano - o.idade, pos: o.pos,
    pe: o.pos === 'LE' || o.pos === 'PE' ? (r.chance(0.7) ? 'E' : 'D') : r.chance(0.8) ? 'D' : r.chance(0.8) ? 'E' : 'A',
    num: 0, at, pot: 0, sal: 0, valor: 0, contrato: o.ano + r.int(0, 3), face: Math.floor(r.next() * 4294967295), clube: o.clube,
    cond: 100, moral: 70, lesao: 0, susp: 0, amarelos: 0, st: statsZero(), hist: [],
  };
  const f = ovr(p);
  p.pot = Math.round(clamp(o.pot ?? f + Math.max(0, 25 - o.idade) * r.range(0.4, 2.1) + r.range(0, 3), f, 95));
  p.sal = Math.max(36e6, Math.round((salarioDe(f) * r.range(0.8, 1.2)) / 1e6) * 1e6);
  p.valor = valorDe(p, `${o.ano}-01-01`);
  return p;
}

const PLANTEL: Pos[] = ['GOL', 'GOL', 'GOL', 'ZAG', 'ZAG', 'ZAG', 'ZAG', 'ZAG', 'LD', 'LD', 'LE', 'LE', 'VOL', 'VOL', 'VOL', 'MC', 'MC', 'MC', 'MC', 'MEI', 'MEI', 'PD', 'PD', 'PE', 'PE', 'ATA', 'ATA', 'ATA', 'ATA'];
const EST_POS: Pos[] = ['ATA', 'ATA', 'PD', 'PE', 'MEI', 'ZAG', 'VOL', 'MC', 'GOL'];

export function idadeSorteada(r: Rng) { return Math.round(clamp(r.gauss(26, 4.4), 18, 37)); }

export function gerarElenco(g: Pick<Game, 'prox'>, r: Rng, clube: string, forcaClube: number, ano: number, militar: boolean): Player[] {
  const conta: Partial<Record<Pos, number>> = {}; const out: Player[] = [];
  const nEst = militar ? 0 : r.int(4, 6);
  const est: Pos[] = []; const pool = r.shuffle([...EST_POS.slice(0, 8)]);
  while (est.length < nEst) est.push(r.chance(0.05) ? 'GOL' : pool[est.length]);
  for (const pos of PLANTEL) {
    const k = (conta[pos] = (conta[pos] ?? 0) + 1);
    const i = est.indexOf(pos); let nat = 'KOR'; let bonus = 0;
    if (i >= 0 && k <= 2) { nat = sortearNacao(r); est.splice(i, 1); bonus = r.range(1, 5); }
    const tit = pos === 'ZAG' || pos === 'MC' || pos === 'VOL' || pos === 'ATA' ? 2 : 1;
    let idade = militar ? r.int(21, 27) : idadeSorteada(r);
    if (!militar && k > tit && r.chance(0.42)) idade = r.int(18, 22);
    const base = forcaClube + (k <= tit ? r.gauss(0.5, 2.6) : r.gauss(-5.5, 3)) - (idade < 21 ? 3 : 0) + bonus;
    out.push(novoJogador(g, r, { pos, nat, idade, alvo: base, clube, ano }));
  }
  numerar(out);
  return out;
}

/** Numeração clássica: titulares de 1 a 11, depois livre. */
export function numerar(l: Player[]) {
  const pref: Record<Pos, number[]> = { GOL: [1, 21, 31], ZAG: [4, 5, 3, 15, 20], LD: [2, 22, 23], LE: [13, 33, 3], VOL: [6, 16, 26], MC: [8, 14, 18, 28], MEI: [10, 24, 30], PD: [7, 17, 27], PE: [11, 19, 77], ATA: [9, 99, 18, 29] };
  const usados = new Set(l.filter((p) => p.num > 0).map((p) => p.num));
  for (const p of [...l].sort((a, b) => ovr(b) - ovr(a))) {
    if (p.num > 0) continue;
    let n = pref[p.pos].find((x) => !usados.has(x)) ?? 0;
    if (!n) { n = 32; while (usados.has(n)) n++; }
    p.num = n; usados.add(n);
  }
}

export const STAFF_NOMES: Record<StaffRole, string> = { aux: 'Auxiliar técnico', prep: 'Preparador físico', gol: 'Treinador de goleiros', med: 'Médico-chefe', olh: 'Olheiro-chefe', base: 'Treinador do Sub-18' };
export const STAFF_EFEITO: Record<StaffRole, string> = {
  aux: 'Melhora o rendimento do time em todos os jogos e o efeito das conversas nas pausas.', prep: 'Poupa fôlego em campo, acelera a recuperação entre jogos e evita lesões.', gol: 'Melhora os goleiros em campo e acelera a evolução deles.',
  med: 'Encurta o tempo das lesões.', olh: 'Estima melhor o potencial e consegue preços melhores nas compras.', base: 'Comanda os jogos do Sub-18, acelera a evolução dos garotos e revela talentos melhores.',
};
export const PAPEIS: StaffRole[] = ['aux', 'prep', 'gol', 'med', 'olh', 'base'];
export function novoStaff(g: Pick<Game, 'prox'>, r: Rng, role: StaffRole, nivel: number, ano: number): Staff {
  const nat = r.chance(0.7) ? 'KOR' : sortearNacao(r); const nv = Math.round(clamp(nivel, 20, 95));
  return { id: 's' + g.prox++, nome: gerarNome(r, nat), nat, ano: ano - r.int(34, 64), role, nivel: nv, sal: Math.round(25 * Math.exp((nv - 30) / 24)) * 1e6, face: Math.floor(r.next() * 4294967295) };
}
export function novoTecnico(r: Rng, ano: number): Coach {
  const nat = r.chance(0.8) ? 'KOR' : sortearNacao(r);
  return { nome: gerarNome(r, nat), nat, face: Math.floor(r.next() * 4294967295), ano: ano - r.int(38, 63) };
}

/** Evolução por turno: jovens crescem até o potencial, veteranos perdem fôlego. */
export function evoluir(r: Rng, p: Player, id: number, mult: number, foco?: AttrKey | 'geral', passo = 1) {
  const f = forca(p.at, p.pos); const ks = Object.keys(PESOS[p.pos]) as AttrKey[];
  if (f < p.pot && id <= 28) {
    const ch = (id <= 19 ? 0.34 : id <= 21 ? 0.27 : id <= 24 ? 0.17 : 0.07) * mult * passo * (p.st.j > 5 ? 1.25 : 0.9);
    if (r.chance(ch)) { const k = foco && foco !== 'geral' && r.chance(0.5) ? foco : r.pick(ks); if (k !== 'gol' || p.pos === 'GOL') p.at[k] = Math.min(97, p.at[k] + r.int(1, 2)); }
  }
  const lim = p.pos === 'GOL' ? 35 : 31;
  if (id >= lim && r.chance((0.07 + (id - lim) * 0.045) * passo)) { const k = r.pick(['vel', 'res', 'vel', ...ks] as AttrKey[]); p.at[k] = Math.max(20, p.at[k] - 1); if (r.chance(0.5)) { const k2 = r.pick(ks); p.at[k2] = Math.max(20, p.at[k2] - 1); } }
}
